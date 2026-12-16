(() => {
  const bubble = document.getElementById('bubble')
  const bubbleText = document.getElementById('bubble-text')
  const bubbleMeta = document.getElementById('bubble-meta')
  const COMPLETION_BUBBLE_MS = 10000

  let hideTimer = null
  let tickTimer = null
  let current = null

  function formatElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    const pad = (value) => String(value).padStart(2, '0')
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
  }

  function clearTimers() {
    if (hideTimer !== null) {
      clearTimeout(hideTimer)
      hideTimer = null
    }
    if (tickTimer !== null) {
      clearInterval(tickTimer)
      tickTimer = null
    }
  }

  function hideBubble() {
    clearTimers()
    current = null
    bubble.hidden = true
    bubbleText.textContent = ''
    bubbleMeta.hidden = true
    bubbleMeta.textContent = ''
  }

  function renderMeta() {
    if (!current) return
    const startedAt = Number(current.startedAt) || 0
    const updatedAt = Number(current.updatedAt) || 0
    if (current.state === 'running' && startedAt > 0) {
      bubbleMeta.textContent = `已用时 ${formatElapsed(Date.now() - startedAt)}`
      bubbleMeta.hidden = false
      return
    }
    if (current.state === 'completed' && startedAt > 0 && updatedAt > startedAt) {
      bubbleMeta.textContent = `用时 ${formatElapsed(updatedAt - startedAt)}`
      bubbleMeta.hidden = false
      return
    }
    bubbleMeta.hidden = true
    bubbleMeta.textContent = ''
  }

  function showBubble(state, payload, persistent) {
    current = { ...payload, state }
    bubbleText.textContent = payload.summary || (state === 'completed' ? '这一轮结束啦！' : '正在处理…')
    renderMeta()
    bubble.hidden = false
    if (persistent) {
      hideTimer = null
    } else {
      hideTimer = setTimeout(hideBubble, COMPLETION_BUBBLE_MS)
    }
  }

  window.petSetBubblePlacement = (placement) => {
    bubble.classList.toggle('below', placement === 'below')
  }

  window.petSetBubble = (payload) => {
    const value = payload || {}
    const state = value.state || 'idle'
    clearTimers()
    if (state === 'running' || state === 'completed') {
      showBubble(state, value, state === 'running')
      if (state === 'running') {
        tickTimer = setInterval(renderMeta, 1000)
      }
    } else {
      hideBubble()
    }
  }
})()
