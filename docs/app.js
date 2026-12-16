(() => {
  const COLS = 8
  const ROWS = 9
  const BASE_W = 156
  const BASE_H = 202
  const ANIMS = {
    idle: { row: 0, durations: [280, 110, 110, 140, 140, 320] },
    runRight: { row: 1, durations: [120, 120, 120, 120, 120, 120, 120, 220] },
    runLeft: { row: 2, durations: [120, 120, 120, 120, 120, 120, 120, 220] },
    waving: { row: 3, durations: [140, 140, 140, 280] },
    running: { row: 7, durations: [120, 120, 120, 120, 120, 220] },
  }
  const COMPLETION_BUBBLE_MS = 10000
  const WAVE_MS = 2400

  const stage = document.getElementById('stage')
  const pet = document.getElementById('pet')
  const bubble = document.getElementById('bubble')
  const bubbleText = document.getElementById('bubble-text')
  const bubbleMeta = document.getElementById('bubble-meta')
  const dragHint = document.getElementById('drag-hint')
  const taskInput = document.getElementById('task-input')
  const startBtn = document.getElementById('start-btn')
  const doneBtn = document.getElementById('done-btn')
  const resetBtn = document.getElementById('reset-btn')
  const sizeRange = document.getElementById('size-range')
  const sizeLabel = document.getElementById('size-label')
  const historyList = document.getElementById('history-list')
  const historyEmpty = document.getElementById('history-empty')
  const clearHistoryBtn = document.getElementById('clear-history')

  const state = {
    base: 'idle',
    waveUntil: 0,
    dragDir: null,
    dragging: false,
    drag: null,
    startedAt: 0,
    completedAt: 0,
    task: '',
    running: false,
    completed: false,
    scale: 1,
    petX: 0,
    petY: 0,
    placed: false,
    history: [],
    hideTimer: null,
    tickTimer: null,
  }

  let currentMode = ''
  let frame = 0
  let frameElapsed = 0
  let lastTs = 0

  pet.style.backgroundImage = 'url("assets/sprite.png")'

  function formatElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    const pad = (value) => String(value).padStart(2, '0')
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
  }

  function formatDuration(ms) {
    const total = Math.max(0, Math.floor(ms / 1000))
    if (total < 60) return `${total} 秒`
    const minutes = Math.floor(total / 60)
    const seconds = total % 60
    if (minutes < 60) return `${minutes} 分 ${seconds} 秒`
    return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分`
  }

  function petSize() {
    return { w: BASE_W * state.scale, h: BASE_H * state.scale }
  }

  function applyPetSize() {
    const { w, h } = petSize()
    pet.style.width = `${w}px`
    pet.style.height = `${h}px`
  }

  function clampPet() {
    const { w, h } = petSize()
    const maxX = Math.max(6, stage.clientWidth - w - 6)
    const maxY = Math.max(6, stage.clientHeight - h - 10)
    state.petX = Math.min(Math.max(6, state.petX), maxX)
    state.petY = Math.min(Math.max(6, state.petY), maxY)
  }

  function placePet() {
    const { w, h } = petSize()
    if (!state.placed) {
      state.petX = stage.clientWidth - w - 22
      state.petY = stage.clientHeight - h - 16
      state.placed = true
    }
    clampPet()
    pet.style.left = `${state.petX}px`
    pet.style.top = `${state.petY}px`
    positionBubble()
  }

  function positionBubble() {
    if (bubble.hidden) return
    const { w, h } = petSize()
    const bw = bubble.offsetWidth || 264
    const bh = bubble.offsetHeight || 96
    let left = state.petX + w - bw + 26
    left = Math.min(Math.max(10, left), Math.max(10, stage.clientWidth - bw - 10))
    let top = state.petY - bh - 8
    const below = top < 8
    if (below) top = Math.min(stage.clientHeight - bh - 8, state.petY + h + 6)
    bubble.classList.toggle('below', below)
    bubble.style.left = `${left}px`
    bubble.style.top = `${Math.max(8, top)}px`
  }

  function stopTimers() {
    if (state.hideTimer !== null) {
      clearTimeout(state.hideTimer)
      state.hideTimer = null
    }
    if (state.tickTimer !== null) {
      clearInterval(state.tickTimer)
      state.tickTimer = null
    }
  }

  function hideBubble() {
    stopTimers()
    bubble.hidden = true
    bubbleText.textContent = ''
    bubbleMeta.textContent = ''
  }

  function renderBubbleMeta() {
    if (state.completed && state.startedAt > 0 && state.completedAt > state.startedAt) {
      bubbleMeta.textContent = `用时 ${formatElapsed(state.completedAt - state.startedAt)}`
    } else if (state.running && state.startedAt > 0) {
      bubbleMeta.textContent = `已用时 ${formatElapsed(Date.now() - state.startedAt)}`
    } else {
      bubbleMeta.textContent = ''
    }
  }

  function showBubble() {
    if (state.completed) {
      bubbleText.textContent = `「${state.task}」这一轮结束啦！`
    } else if (state.running) {
      bubbleText.textContent = `正在处理「${state.task}」`
    } else {
      hideBubble()
      return
    }
    renderBubbleMeta()
    bubble.hidden = false
    positionBubble()
  }

  function updateButtons() {
    doneBtn.disabled = !state.running
    startBtn.textContent = state.completed ? '再来一轮' : '开始任务'
  }

  function renderHistory() {
    historyList.textContent = ''
    historyEmpty.hidden = state.history.length > 0
    clearHistoryBtn.hidden = state.history.length === 0
    for (const entry of state.history) {
      const li = document.createElement('li')
      const time = document.createElement('span')
      time.className = 'h-time'
      const date = new Date(entry.completedAt)
      time.textContent = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      const task = document.createElement('span')
      task.className = 'h-task'
      task.textContent = entry.task
      task.title = entry.task
      const dur = document.createElement('span')
      dur.className = 'h-dur'
      dur.textContent = formatDuration(entry.durationMs)
      li.append(time, task, dur)
      historyList.append(li)
    }
  }

  function addHistory(entry) {
    state.history.unshift(entry)
    if (state.history.length > 5) state.history.length = 5
    renderHistory()
  }

  function startTask() {
    const task = taskInput.value.trim() || '做 GitHub 发布页'
    stopTimers()
    state.task = task
    state.startedAt = Date.now()
    state.completedAt = 0
    state.running = true
    state.completed = false
    state.base = 'running'
    state.waveUntil = 0
    showBubble()
    state.tickTimer = setInterval(renderBubbleMeta, 1000)
    updateButtons()
  }

  function completeTask() {
    if (!state.running) return
    state.completedAt = Date.now()
    state.running = false
    state.completed = true
    state.base = 'waving'
    state.waveUntil = performance.now() + WAVE_MS
    if (state.tickTimer !== null) {
      clearInterval(state.tickTimer)
      state.tickTimer = null
    }
    showBubble()
    addHistory({
      task: state.task,
      completedAt: state.completedAt,
      durationMs: Math.max(0, state.completedAt - state.startedAt),
    })
    state.hideTimer = setTimeout(hideBubble, COMPLETION_BUBBLE_MS)
    updateButtons()
  }

  function resetDemo() {
    stopTimers()
    state.running = false
    state.completed = false
    state.base = 'idle'
    state.waveUntil = 0
    state.startedAt = 0
    state.completedAt = 0
    state.task = ''
    state.scale = 1
    state.placed = false
    state.dragDir = null
    state.dragging = false
    sizeRange.value = '100'
    sizeLabel.textContent = '100%'
    taskInput.value = '做 GitHub 发布页'
    dragHint.classList.remove('gone')
    applyPetSize()
    hideBubble()
    placePet()
    updateButtons()
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts
    const delta = Math.min(100, ts - lastTs)
    lastTs = ts
    if (state.base === 'waving' && performance.now() > state.waveUntil) {
      state.base = 'idle'
    }
    let mode = state.base
    if (state.dragDir === 'left') mode = 'runLeft'
    else if (state.dragDir === 'right') mode = 'runRight'
    else if (state.dragDir === 'running') mode = 'running'
    if (mode !== currentMode) {
      currentMode = mode
      frame = 0
      frameElapsed = 0
    }
    const anim = ANIMS[mode] || ANIMS.idle
    frameElapsed += delta
    let safety = 0
    while (frameElapsed >= anim.durations[frame] && safety < 16) {
      frameElapsed -= anim.durations[frame]
      frame = (frame + 1) % anim.durations.length
      safety += 1
    }
    pet.style.backgroundPosition = `${(frame / (COLS - 1)) * 100}% ${(anim.row / (ROWS - 1)) * 100}%`
    requestAnimationFrame(loop)
  }

  // ----- dragging (no momentum, no fling) -----
  pet.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    event.preventDefault()
    pet.setPointerCapture(event.pointerId)
    state.dragging = true
    state.drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      petX: state.petX,
      petY: state.petY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: performance.now(),
    }
    state.dragDir = 'running'
    pet.classList.add('dragging')
    dragHint.classList.add('gone')
    positionBubble()
  })

  pet.addEventListener('pointermove', (event) => {
    if (!state.dragging || !state.drag || event.pointerId !== state.drag.pointerId) return
    event.preventDefault()
    const now = performance.now()
    const drag = state.drag
    const dx = event.clientX - drag.lastX
    const dy = event.clientY - drag.lastY
    const dt = Math.max(now - drag.lastT, 1)
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    drag.lastT = now
    const vx = dx / dt
    const vy = dy / dt
    if (Math.abs(vx) > 0.08 || Math.abs(vy) > 0.08) {
      if (Math.abs(vx) > 0.1 && Math.abs(vx) >= Math.abs(vy) * 0.7) {
        state.dragDir = vx > 0 ? 'right' : 'left'
      } else {
        state.dragDir = 'running'
      }
    }
    state.petX = drag.petX + (event.clientX - drag.startX)
    state.petY = drag.petY + (event.clientY - drag.startY)
    clampPet()
    pet.style.left = `${state.petX}px`
    pet.style.top = `${state.petY}px`
    positionBubble()
  })

  function endDrag(event) {
    if (!state.dragging) return
    if (event && state.drag && event.pointerId !== state.drag.pointerId) return
    state.dragging = false
    state.drag = null
    state.dragDir = null
    pet.classList.remove('dragging')
    if (event && pet.hasPointerCapture && pet.hasPointerCapture(event.pointerId)) {
      pet.releasePointerCapture(event.pointerId)
    }
  }
  pet.addEventListener('pointerup', endDrag)
  pet.addEventListener('pointercancel', endDrag)
  pet.addEventListener('lostpointercapture', () => {
    if (state.dragging) {
      state.dragging = false
      state.drag = null
      state.dragDir = null
      pet.classList.remove('dragging')
    }
  })
  pet.addEventListener('contextmenu', (event) => event.preventDefault())

  // ----- controls -----
  startBtn.addEventListener('click', startTask)
  doneBtn.addEventListener('click', completeTask)
  resetBtn.addEventListener('click', resetDemo)
  taskInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      startTask()
    }
  })
  clearHistoryBtn.addEventListener('click', () => {
    state.history = []
    renderHistory()
  })
  sizeRange.addEventListener('input', () => {
    const next = Number(sizeRange.value) / 100
    const old = petSize()
    const target = petSize()
    const anchorX = state.petX + old.w
    const anchorY = state.petY + old.h
    state.scale = next
    sizeLabel.textContent = `${Math.round(next * 100)}%`
    applyPetSize()
    const size = petSize()
    state.petX = anchorX - size.w
    state.petY = anchorY - size.h
    clampPet()
    pet.style.left = `${state.petX}px`
    pet.style.top = `${state.petY}px`
    positionBubble()
  })

  let resizeTimer = null
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      clampPet()
      pet.style.left = `${state.petX}px`
      pet.style.top = `${state.petY}px`
      positionBubble()
    }, 80)
  })

  // ----- copy install command -----
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.append(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    }
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const ok = await copyText(button.dataset.copy)
      const label = button.querySelector('.btn-label') || button
      const original = label.textContent
      label.textContent = ok ? '已复制 ✓' : '复制失败，请手动复制'
      setTimeout(() => {
        label.textContent = original
      }, 1600)
    })
  }

  // ----- init -----
  applyPetSize()
  placePet()
  renderHistory()
  updateButtons()
  requestAnimationFrame(loop)
})()
