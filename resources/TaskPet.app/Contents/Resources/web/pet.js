(() => {
  const pet = document.getElementById('pet')

  let COLS = 8
  let ROWS = 9
  const STATES = {
    idle: { row: 0, durations: [280, 110, 110, 140, 140, 320] },
    runRight: { row: 1, durations: [120, 120, 120, 120, 120, 120, 120, 220] },
    runLeft: { row: 2, durations: [120, 120, 120, 120, 120, 120, 120, 220] },
    waving: { row: 3, durations: [140, 140, 140, 280] },
    running: { row: 7, durations: [120, 120, 120, 120, 120, 220] },
  }
  const DRAG_STATES = {
    left: 'runLeft',
    right: 'runRight',
    up: 'running',
    down: 'running',
    busy: 'running',
  }
  const CELEBRATE_MS = 2400

  let baseState = 'idle'
  let baseUntil = 0
  let dragState = null
  let mode = 'idle'
  let frame = 0
  let frameElapsed = 0
  let lastTs = null

  function applyFrame() {
    const meta = STATES[mode] || STATES.idle
    const x = (frame / (COLS - 1)) * 100
    const y = (meta.row / (ROWS - 1)) * 100
    pet.style.backgroundPosition = `${x}% ${y}%`
  }

  function applyMode(next) {
    if (mode === next) return
    mode = next
    frame = 0
    frameElapsed = 0
    applyFrame()
  }

  function resolveMode(now) {
    if (baseState === 'waving' && now > baseUntil) baseState = 'idle'
    return dragState || baseState
  }

  function frameLoop(ts) {
    if (lastTs === null) lastTs = ts
    const delta = Math.min(100, ts - lastTs)
    lastTs = ts
    const now = performance.now()
    if (baseState === 'waving' && now > baseUntil) {
      baseState = 'idle'
      if (!dragState) applyMode('idle')
    }
    const meta = STATES[mode] || STATES.idle
    frameElapsed += delta
    let safety = 0
    while (frameElapsed >= (meta.durations[frame] || 150) && safety < 8) {
      frameElapsed -= meta.durations[frame] || 150
      frame = (frame + 1) % meta.durations.length
      safety += 1
    }
    applyFrame()
    requestAnimationFrame(frameLoop)
  }

  window.petSetSprite = (payload) => {
    const current = payload || {}
    if (typeof current.dataUrl === 'string') {
      pet.style.backgroundImage = `url("${current.dataUrl}")`
    }
    if (Number.isInteger(current.columns) && current.columns > 0) COLS = current.columns
    if (Number.isInteger(current.rows) && current.rows > 0) ROWS = current.rows
    pet.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`
    applyFrame()
  }

  window.petSetState = (payload) => {
    const current = payload || {}
    const state = current.state || 'idle'
    if (state === 'running') {
      baseState = 'running'
      baseUntil = 0
    } else if (state === 'completed') {
      baseState = 'waving'
      baseUntil = performance.now() + CELEBRATE_MS
    } else {
      baseState = 'idle'
      baseUntil = 0
    }
    if (!dragState) applyMode(baseState)
  }

  window.petSetDrag = (payload) => {
    const current = payload || {}
    const direction = current.direction || null
    dragState = direction ? (DRAG_STATES[direction] || 'running') : null
    applyMode(resolveMode(performance.now()))
  }

  applyFrame()
  requestAnimationFrame(frameLoop)
})()
