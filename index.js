/**
 * DSH Task Pet — Host bridge.
 *
 * Watches top-level DSH sessions, writes their latest task into a small state
 * file, and owns the native macOS pet process. The pet itself is a separate
 * AppKit app (`resources/TaskPet.app`); it does not depend on Petdex Desktop
 * and is stopped when this plugin is disabled.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatSummary, latestUserTaskInfo } from './lib/task.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const PET_EXECUTABLE = join(HERE, 'resources', 'TaskPet.app', 'Contents', 'MacOS', 'TaskPet')
const STATE_DIR = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'data', 'task-pet')
const STATE_FILE = join(STATE_DIR, 'state.json')

/** Epoch ms when the current task started, keyed by session. */
const activeStarts = new Map()

/** Atomically publish the pet's current state for the native window. */
function writeState(state, sessionId, title, summary, extra = {}) {
  try {
    mkdirSync(STATE_DIR, { recursive: true })
    const temporary = join(STATE_DIR, `.state-${process.pid}.tmp`)
    writeFileSync(temporary, JSON.stringify({
      state,
      sessionId: sessionId ? String(sessionId) : '',
      title,
      summary,
      task: extra.task || '',
      startedAt: extra.startedAt || 0,
      updatedAt: Date.now(),
    }))
    renameSync(temporary, STATE_FILE)
  } catch {
    // A failed state write must never affect DSH.
  }
}

function writeIdle() {
  writeState('idle', '', '', '')
}

/** Read the live title from DSH when its title service is available. */
function titleOf(ctx, sessionId) {
  try {
    const session = ctx.sessions.get(sessionId)
    if (!session) return ''
    return ctx.get('sessionTitle')?.get(session)?.title || ''
  } catch {
    return ''
  }
}

/** Latest direct human prompt in the session, used as the running task. */
function currentTaskInfo(ctx, sessionId) {
  try {
    const session = ctx.sessions.get(sessionId)
    if (!session || typeof session.snapshotEvents !== 'function') return { task: '', startedAt: 0 }
    return latestUserTaskInfo(session.snapshotEvents())
  } catch {
    return { task: '', startedAt: 0 }
  }
}

/** Publish one start/finish edge for a top-level session. */
function report(ctx, sessionId, running) {
  const title = titleOf(ctx, sessionId)
  const info = currentTaskInfo(ctx, sessionId)
  const task = info.task || title
  const now = Date.now()
  let startedAt = info.startedAt || activeStarts.get(sessionId) || 0
  if (running) {
    startedAt = startedAt || now
    activeStarts.set(sessionId, startedAt)
  } else {
    activeStarts.delete(sessionId)
  }
  writeState(running ? 'running' : 'completed', sessionId, title, formatSummary(task, running), { task, startedAt })
}

/** The native pet is a macOS window; DSH supplies the live session state. */
export const inject = ['sessions']

export function apply(ctx) {
  ctx.effect(() => {
    writeIdle()
    let child
    if (process.platform === 'darwin' && existsSync(PET_EXECUTABLE)) {
      child = spawn(PET_EXECUTABLE, [], {
        stdio: 'ignore',
        env: {
          ...process.env,
          TASK_PET_PARENT_PID: String(process.pid),
          TASK_PET_STATE: STATE_FILE,
        },
      })
      child.on('error', () => {})
    }
    return () => {
      writeIdle()
      if (child && child.exitCode === null) {
        try {
          child.kill('SIGTERM')
        } catch {
          // The pet may have been closed by the user.
        }
      }
    }
  }, 'task-pet: native window and state file')

  ctx.on('api-session/status', (sessionId, running) => {
    const session = ctx.sessions.get(sessionId)
    if (session?.header.origin === 'subagent') return
    report(ctx, sessionId, running)
  })

  // Seed a task already in flight when DSH (or this plugin) starts.
  void (async () => {
    try {
      const controller = ctx.get('sessionController')
      if (!controller) return
      const list = await controller.list({}, AbortSignal.timeout(5000))
      for (const summary of list.items) {
        if (!summary.running || summary.origin === 'subagent') continue
        report(ctx, summary.sessionId, true)
      }
    } catch {
      // Live status events still work if the initial list is unavailable.
    }
  })()
}
