import test from 'node:test'
import assert from 'node:assert/strict'
import { formatSummary, latestUserTask, latestUserTaskInfo } from '../lib/task.js'

test('picks the latest direct human prompt', () => {
  const events = [
    { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'first task' }] } },
    { type: 'user/message', data: { source: { kind: 'plugin', form: 'notice' }, content: [{ type: 'text', text: 'synthetic notice' }] } },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'reply' }] } } },
    { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: '  做 GitHub 发布页  ' }] } },
  ]
  assert.equal(latestUserTask(events), '做 GitHub 发布页')
})

test('joins text blocks and normalizes whitespace', () => {
  const events = [{
    type: 'user/message',
    data: {
      source: { kind: 'user' },
      content: [
        { type: 'text', text: 'line one' },
        { type: 'image', image: {} },
        { type: 'text', text: ' line   two' },
      ],
    },
  }]
  assert.equal(latestUserTask(events), 'line one line two')
})

test('ignores sessions without direct prompts and bounds long prompts', () => {
  assert.equal(latestUserTask([]), '')
  assert.equal(latestUserTask(undefined), '')
  const long = { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'x'.repeat(300) }] } }
  assert.equal(latestUserTask([long]).length, 160)
})

test('task info carries the user event time for the elapsed timer', () => {
  const events = [
    { type: 'user/message', time: 1700000000000, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '做发布页' }] } },
  ]
  assert.deepEqual(latestUserTaskInfo(events), { task: '做发布页', startedAt: 1700000000000 })
  assert.deepEqual(latestUserTaskInfo([]), { task: '', startedAt: 0 })
})

test('running summary names the task', () => {
  assert.equal(formatSummary('做发布页', true), '正在处理「做发布页」')
  assert.equal(formatSummary('', true), '正在处理…')
})

test('completion summary names the task', () => {
  assert.equal(formatSummary('做发布页', false), '「做发布页」这一轮结束啦！')
  assert.equal(formatSummary('', false), '这一轮结束啦！')
})
