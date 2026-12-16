# Architecture

DSH Task Pet has two halves: a small DSH Host plugin that knows what DSH is
doing, and a native macOS app that draws the pet. They talk through one JSON
file, so the pet keeps working even if the DSH UI reloads.

```mermaid
flowchart LR
    DSH[DSH Host] -->|api-session/status| Bridge[index.js<br/>Host bridge]
    DSH -->|sessionController.list<br/>seed running tasks| Bridge
    Bridge -->|state.json<br/>atomic rename| State[(~/.dsh/data/task-pet/state.json)]
    State -->|poll 4x/s| App[TaskPet.app<br/>Swift + AppKit]
    App --> Pet[Pet panel<br/>interactive]
    App --> Bubble[Bubble panel<br/>click-through]
    Pack[(pet pack<br/>pet.json + sprite.png)] --> App
```

## Host bridge (`index.js`)

- Filtered to top-level sessions: events whose `session.header.origin` is
  `subagent` are ignored.
- On every `api-session/status` edge it writes the latest direct human prompt
  from the session log (`latestUserTaskInfo`), its event timestamp as
  `startedAt`, and the formatted bubble copy.
- On plugin start it clears the state to `idle`, then seeds any session that is
  already running via `sessionController.list`.
- It owns the native process: `spawn(TaskPet.app/Contents/MacOS/TaskPet)` with
  `TASK_PET_PARENT_PID` and `TASK_PET_STATE`, and sends `SIGTERM` on dispose.
  The app also watches the parent PID and exits if DSH goes away.

The state file is intentionally tiny and atomic (write temp + rename):

```json
{
  "state": "running",
  "sessionId": "session-…",
  "title": "…",
  "task": "做发布页",
  "summary": "正在处理「做发布页」",
  "startedAt": 1797435699000,
  "updatedAt": 1797435711616
}
```

`state` is `running`, `completed` or `idle`. The bubble is never rendered by
DSH; it is drawn by the native app from `summary`. `startedAt` is the time of
the latest direct user prompt; the app uses it for the live timer and for the
duration shown on completion.

## Native app (`app/main.swift`)

Two borderless `NSPanel`s with `.nonactivatingPanel`, floating level, no
activation and no dock icon (`LSUIElement`):

| Window | Size | Mouse events |
|---|---|---|
| Pet panel | `cellWidth × cellHeight × scale` | interactive |
| Bubble panel | `300 × 178` (fixed canvas, transparent) | ignored (`ignoresMouseEvents = true`) |

Both are transparent (`isOpaque = false`, clear background, WKWebView
`drawsBackground = false`). They join all spaces and can show over full-screen
apps. The pet panel contains a WKWebView for the sprite and an overlay
`PetHitView` that receives mouse events. The bubble panel contains a second
WKWebView and sits above/below the pet, clamped to the visible screen frame.

### Pet pack loading

`loadPetPack()` checks candidates in order:

1. `TASK_PET_PACK` environment variable
2. `~/.dsh/data/task-pet/pack/`
3. `TaskPet.app/Contents/Resources/pack/` (bundled demo pack)

A pack is `pet.json` + `sprite.png`; the sprite is passed to the WKWebView as a
data URL through `window.petSetSprite({ dataUrl, columns, rows })`. The window
base size comes from `cellWidth` / `cellHeight`, so different packs can have
different proportions without touching the Swift code.

### Animation (`app/web/pet.js`)

The atlas uses the Codex/Petdex 8×9 (or 8×11) contract. Rows used by the app:

| Row | Frames | Used for |
|---|---|---|
| 0 | 6 | idle |
| 1 | 8 | dragging right |
| 2 | 8 | dragging left |
| 3 | 4 | completion wave |
| 7 | 6 | running / active |

`petSetState({ state })` chooses idle / running / waving. `petSetDrag({ direction })`
is pushed by the native drag tracker: left → row 2, right → row 1, up/down →
row 7. On mouse-up the drag state is cleared and the previous task state
resumes. The bubble is separate: `running` shows the task text and a live
elapsed timer (ticked in the bubble page from `startedAt`), `completed` shows
the completion text plus `updatedAt - startedAt` for 10 seconds, `idle` hides
it.

### Drag: no physics, no fling

`beginDrag` records the mouse position and window origin. `continueDrag` sets
the window origin to `startOrigin + (mouse - startMouse)` and clamps it to the
visible screen frame. There is no velocity, no deceleration, no momentum and no
mouse-up kick; releasing the button leaves the window exactly where the pointer
let go. Drag direction is derived from the pointer delta over time only to pick
an animation row.

### Resize and persistence

- Right-click → 大小 → 50 / 60 / 75 / 100 / 125 / 150 %.
- Option or Command + scroll (or trackpad pinch) changes scale by
  `1.005^delta`, clamped to 0.4–1.5.
- The bottom-right corner is the anchor, so the pet grows upward/leftward
  without jumping.
- Position and scale are stored in `UserDefaults` under `local.dsh.task-pet`
  (`pet.x`, `pet.y`, `pet.scale`) and restored on launch, clamped to the
  current screen.
- `重置位置和大小` restores the default 75% and bottom-right position.

### Completion history and pack reload

When the app sees a fresh `completed` state it appends
`{task, startedAt, completedAt, durationMs}` to `pet.history` in the
`local.dsh.task-pet` defaults domain, capped at 5 entries (deduplicated by
`completedAt`). The right-click menu reads this array for「最近完成」and can
clear it. The same menu can open the user pack folder and reload
`loadPetPack()` in place; the spritesheet is re-pushed to the pet web view and
the window is resized if the new pack uses a different cell size.

## Why a state file?

DSH plugin lifetimes and the desktop window are independent. Writing one small
file means the pet can start before a session exists, survive DSH UI reloads and
remain inspectable for debugging (`cat ~/.dsh/data/task-pet/state.json`). It
also avoids exposing an HTTP server or socket that would need custom DSH
permissions.

## Build and tests

- `bash app/build.sh` compiles with `swiftc -O`, copies `Info.plist`, web assets
  and the pack into `resources/TaskPet.app`, and ad-hoc signs it.
- `node --test` covers the prompt extraction/formatting helpers and validates
  the bundled pack grid and the built bundle.
- `scripts/import-pet.py` normalizes Petdex/Codex packs and computes the crop
  from the rows the app actually animates.
