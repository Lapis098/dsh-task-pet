# Extending DSH Task Pet

DSH Task Pet is deliberately small and macOS-first. These are the stable places
to build on it without touching the app internals.

## 1. Pet packs (art + animation)

A pack is a directory with:

```text
pack/
├── pet.json
└── sprite.png
```

- `sprite.png`: 8 columns × 9 rows (or 8 × 11) atlas, uniform cells.
- `pet.json`: `displayName`, `sprite`, `cellWidth`, `cellHeight`, `columns`,
  `rows`, optional `description`, `author`, `source`.
- Rows used by the app: `0` idle, `1` run right, `2` run left, `3` waving,
  `7` running.
- Import from Petdex / Codex packs:

  ```sh
  python3 -m pip install pillow
  python3 scripts/import-pet.py <petdex-slug | folder | pack.zip>
  ```

  The importer crops the used rows, normalizes the atlas and writes
  `~/.dsh/data/task-pet/pack/`. Right-click the pet →「重新载入宠物包」or restart.

Full format notes: [pet-packs.md](pet-packs.md).

## 2. State bridge (any tool / agent → the pet)

The DSH Host plugin and the native app talk through one JSON file:

`~/.dsh/data/task-pet/state.json` (override with `TASK_PET_STATE`; the plugin
sets it automatically). It is written atomically (temp file + rename) and
polled four times per second.

```json
{
  "state": "running",
  "sessionId": "external",
  "title": "做 GitHub 发布页",
  "task": "做 GitHub 发布页",
  "summary": "正在处理「做 GitHub 发布页」",
  "startedAt": 1797435699000,
  "updatedAt": 1797435711616
}
```

| field | meaning |
|---|---|
| `state` | `running`, `completed` or `idle` |
| `task` | raw task text, used for the history list |
| `summary` | bubble copy; the app displays this verbatim |
| `startedAt` | epoch ms; the app ticks the live timer from it |
| `updatedAt` | epoch ms; completion duration is `updatedAt - startedAt` |
| `sessionId`, `title` | optional metadata |

Put a `running` state with a `startedAt` in the past to show elapsed time
immediately. Put `completed` to trigger the wave, target duration and a
`最近完成` entry. Write `idle` to hide the bubble.

### CLI helper

```sh
# running task with 12s already elapsed
python3 scripts/pet-state.py "做发布页" --elapsed 12

# completion (wave + "用时 ..." bubble + history entry)
python3 scripts/pet-state.py "做发布页" --state completed --elapsed 18

# idle
python3 scripts/pet-state.py --state idle

# print JSON without writing
python3 scripts/pet-state.py "做发布页" --dry-run
```

Use `--dir` to target another state directory, e.g. one passed via
`TASK_PET_STATE`.

> While the DSH plugin is active it overwrites this file on DSH session events,
> so a third-party writer lasts until the next event. For a permanent
> integration, either emit DSH session activity, fork `index.js`, or run with
> the plugin disabled and drive the app directly.

## 3. Source and extension points

- `app/main.swift` — AppKit panels, pack loading, drag/resize, timer payload,
  history and context menu. Build with `bash app/build.sh`.
- `app/web/pet.js` — sprite animation state machine; add a row/state in
  `STATES` and send it via `petSetState` / `petSetDrag`.
- `app/web/bubble.js` — bubble copy, elapsed timer and auto-hide.
- `index.js` / `lib/task.js` — DSH session → state bridge; the pure helpers are
  covered by `node --test`.
- `resources/TaskPet.app` — the committed build; the app is ad-hoc signed and
  loaded from the plugin.

Want a new trigger (e.g. "PR opened", "build failed")? The cleanest path is to
write the state file from your own script, or add a listener next to
`api-session/status` in `index.js` and call `writeState(...)`.

## 4. Keep it human-centred and macOS-first

The project is macOS-only; Windows and Linux are not planned. Contributions are
most useful when they improve macOS behaviour: window/spaces/full-screen
handling, focus and activation, trackpad/scroll feel, Retina rendering, native
menus and accessibility. Keep the pet packs and state contracts clean so the desktop app stays easy to fork and remix on macOS.

## Licensing

Code is MIT. Bundled DeepSeek "Blue Big Fat Fish" fan art is separate — see [NOTICE.md](../NOTICE.md).
