(() => {
  const bubble = document.getElementById('bubble')
  const bubbleText = document.getElementById('bubble-text')
  const COMPLETION_BUBBLE_MS = 10000

  let bubbleTimer = null

  function hideBubble() {
    if (bubbleTimer !== null) {
      clearTimeout(bubbleTimer)
      bubbleTimer = null
    }
    bubble.hidden = true
    bubbleText.textContent = ''
  }

  function showBubble(text, persistent) {
    bubbleText.textContent = text || '正在处理…'
    bubble.hidden = false
    if (bubbleTimer !== null) {
      clearTimeout(bubbleTimer)
      bubbleTimer = null
    }
    if (!persistent) {
      bubbleTimer = setTimeout(hideBubble, COMPLETION_BUBBLE_MS)
    }
  }

  window.petSetBubble = (payload) => {
    const current = payload || {}
    const state = current.state || 'idle'
    if (state === 'running') {
      showBubble(current.summary || '正在处理…', true)
    } else if (state === 'completed') {
      showBubble(current.summary || '这一轮结束啦！', false)
    } else {
      hideBubble()
    }
  }
})()
