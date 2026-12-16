/** Pure helpers shared by the DSH plugin and its tests. */

/** Latest direct human prompt plus its event time (Unix ms), if available. */
export function latestUserTaskInfo(events) {
  if (!Array.isArray(events)) return { task: '', startedAt: 0 }
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]
    if (event?.type !== 'user/message') continue
    const data = event.data
    if (data?.source?.kind !== 'user') continue
    const content = Array.isArray(data.content) ? data.content : []
    const text = content
      .filter((block) => block?.type === 'text' && typeof block.text === 'string')
      .map((block) => block.text)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (text) {
      const time = Number(event.time)
      return { task: text.slice(0, 160), startedAt: Number.isFinite(time) && time > 0 ? time : 0 }
    }
  }
  return { task: '', startedAt: 0 }
}

/** Latest direct human prompt text in a session, normalized and bounded. */
export function latestUserTask(events) {
  return latestUserTaskInfo(events).task
}

/** Bubble copy for a running or completed task. */
export function formatSummary(task, running) {
  if (running) {
    return task ? `正在处理「${task}」` : '正在处理…'
  }
  return task ? `「${task}」这一轮结束啦！` : '这一轮结束啦！'
}
