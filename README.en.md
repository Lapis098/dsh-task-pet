<div align="center">
  <img src="assets/banner.png" alt="DSH Task Pet — a task-aware macOS desktop pet" width="100%" />
</div>

<p align="center">
  <b>English</b> · <a href="README.md">中文</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-22c55e.svg" /></a>
  <img alt="Platform: macOS 13+" src="https://img.shields.io/badge/platform-macOS%2013%2B-0f172a.svg?logo=apple&logoColor=white" />
  <img alt="DeepSeek Harness plugin" src="https://img.shields.io/badge/DeepSeek%20Harness-plugin-4d6bfe.svg" />
  <img alt="Swift + AppKit + WKWebView" src="https://img.shields.io/badge/Swift-AppKit%20%2B%20WKWebView-f05138.svg?logo=swift&logoColor=white" />
</p>

<p align="center">
  <a href="https://lapis098.github.io/dsh-task-pet/"><b>Try the interactive demo →</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Lapis098/dsh-task-pet/releases">Download a release</a>
</p>

**DSH Task Pet** is a macOS desktop pet plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

It does more than animate: while a task is running, its bubble keeps showing **what you are working on** and its elapsed time; when the task ends, the pet waves and shows a completion message. Dragging plays a **run animation** in the drag direction and stops the moment you let go — **no momentum, no fling**. Size and position are easy to change, and recent completions are remembered. A DeepSeek fan-art "Blue Big Fat Fish" demo pack is included, and any Petdex / Codex pack can be imported instead.

![Demo: live task bubble, drag animation, completion wave](assets/demo.gif)

## Why this exists

When an AI task runs in the background, the hard part is not waiting — it is that you cannot tell when it is done. You keep waiting, or the task finished long ago while the background feels idle.

DSH Task Pet turns “a task is running” and “the task is done” into visible desktop feedback: the bubble shows the current task and elapsed time, the pet waves when it finishes, and the last five completions stay available. Like ChatGPT's desktop pet, it sits beside you so you do not have to keep switching windows to check.

**Make background task completion visible.**

There are already several good DSH pet projects. We focus on the native macOS experience, and keep the pet packs, state file and source open for other developers to extend.

## Why this one

| | What you get |
|---|---|
| **Live task bubble** | While a top-level task runs, the bubble shows the latest direct prompt; when it finishes it switches to a completion line for 10 seconds. It is a separate click-through window and never blocks the desktop. |
| **Task timer** | The running bubble shows elapsed time; completion shows total duration. No need to switch back to the window for long tasks. |
| **Recent completions** | Keeps the last 5 finished tasks with time, title and duration. Right-click → **Recent completions** to view, or clear them. |
| **Drag animation, no fling** | Left/right drags play `run-left` / `run-right` frames; vertical drags play the active frames. Release stops instantly. No velocity, no inertia, no throwing. |
| **Easy sizing** | Right-click for 50–150% presets, or hold `⌥` / `⌘` and scroll (trackpad pinch also works) for continuous 40–150% scaling. Position and scale are saved. |
| **Tight hit area** | The window wraps the rendered sprite plus 2 px per side — about **117×152 pt** at the default 75%. Clicking empty desktop never grabs the pet. |
| **Native macOS** | Two non-activating AppKit panels + WKWebView: no focus stealing, no Dock icon, joins all spaces and full-screen apps. No Electron, no Petdex Desktop. |
| **Follows DSH** | The DSH plugin starts the pet and reaps it when disabled; subagent sessions are ignored; a task already in flight at startup is picked up. |
| **Bring your own pet** | Ships with a DeepSeek fan-art "Blue Big Fat Fish" demo pack; `scripts/import-pet.py` imports a Petdex slug, a Codex pack folder, or a zip. |
| **Lightweight** | Zero npm runtime dependencies. The built `TaskPet.app` is committed, so installing needs no compiler. |

## Installation

### Requirements

- macOS 13 or newer
- DeepSeek Harness installed and signed in (use the `desktop` profile on the Desktop app; replace `desktop` with your profile name on other builds)
- Xcode Command Line Tools only if you rebuild from source (`xcode-select --install`)

### Install from GitHub

```sh
dsh plugin --profile desktop add github:Lapis098/dsh-task-pet
```

Restart DSH Desktop (or reload the profile). If the plugin is not auto-enabled, enable **DSH Task Pet** in the plugin settings. The pet appears near the bottom-right corner.

> If the command reports `pnpm was not found`, install pnpm first (for example `npm i -g pnpm`); DSH's plugin command installs plugins through pnpm.

### Install from a local checkout

```sh
git clone https://github.com/Lapis098/dsh-task-pet.git
dsh plugin --profile desktop add ./dsh-task-pet
```

### Uninstall

```sh
dsh plugin --profile desktop remove dsh-task-pet
```

Disabling the plugin also exits the pet process. Imported packs live in `~/.dsh/data/task-pet/` and are kept on uninstall; remove that folder for a clean removal.

> No pet after the first launch? Check [docs/troubleshooting.md](docs/troubleshooting.md).

## Usage

| Action | Result |
|---|---|
| Hold left mouse and drag | Moves the pet; left/right plays the corresponding run animation, release stops with zero momentum |
| Right-click the pet | Size presets (50/60/75/100/125/150%), recent completions, open pack folder, reload pack, reset position & size |
| `⌥` or `⌘` + scroll / pinch | Continuous 40–150% scaling, anchored at the bottom-right |
| Task running | Bubble keeps showing the current task + elapsed time (up to 3 lines, ellipsized) |
| Task completed | Wave + completion bubble with duration, hidden after 10 seconds |
| Click outside the pet or on the bubble | Does not steal focus or block the window underneath |

Position and scale are stored in the `local.dsh.task-pet` defaults domain and clamped back onto the visible screen on launch.

## Use another pet

The bundled pet is a **Blue Big Fat Fish** fan pack (Petdex slug `deepseek-2`, submitted by dengqingnian; a fan-made DeepSeek personification, not an official character). To swap it:

```sh
python3 -m pip install pillow
python3 scripts/import-pet.py <petdex-slug | pack-folder | pack.zip>
```

For example:

```sh
python3 scripts/import-pet.py anon
python3 scripts/import-pet.py ~/.codex/pets/deepseek-2
```

Imported packs are written to `~/.dsh/data/task-pet/pack/`, which takes priority over the bundled pack. Right-click the pet → **Reload pet pack** to apply immediately; it also loads on the next launch. Use `--name "My Pet"` to override the displayed name.

Format details (8×9 / 8×11 atlas, crop rules, metadata) are in [docs/pet-packs.md](docs/pet-packs.md).

## macOS only

The Mac experience is the single focus: native, lightweight and out of your way.

- **Native Swift + AppKit panels + WKWebView** — not an Electron wrapper; fast to start, small in memory, zero npm runtime dependencies.
- **No focus stealing, no Dock icon** — non-activating windows; a click-through bubble; it never interrupts typing, meetings or window switching.
- **Spaces, full screen and multiple displays** — joins all Spaces, works beside full-screen apps, and clamps back into the visible area after display/resolution changes (menu bar and Dock aware).
- **Mac input idioms** — mouse drag, native context menu, trackpad pinch, and `⌥` / `⌘` + scroll for continuous scaling.
- **System details** — bubble follows light/dark appearance; flips below the pet near the top edge with its tail; crisp on Retina.
- **Low footprint** — one lightweight native process, no background service; exits when the plugin is disabled.

macOS only. Windows and Linux are not planned; every bit of effort goes into the Mac.

## How it compares

Other DSH pet projects were studied first. They each make different trade-offs; DSH Task Pet focuses on **native macOS windows + a live task-text bubble + drag feel**, and deliberately does not build a pet marketplace or a big settings page.

| | **DSH Task Pet** | [ysyyhhh/dsh-pet](https://github.com/ysyyhhh/dsh-pet) | [sereinmono/dsh-desktop-pet](https://github.com/sereinmono/dsh-desktop-pet) | [NattoCB/dsh-plugin-petdex-market](https://github.com/NattoCB/dsh-plugin-petdex-market) |
|---|---|---|---|---|
| Platform | **macOS** | Windows / Linux (no macOS) | Windows / Linux (macOS pending) | macOS |
| Window | **Native Swift + AppKit, two panels** | Native Win32 / X11 | Neutralino transparent layer | Native Swift + AppKit |
| Live task text while running | **✅ persistent task bubble + timer** | ❌ status animation only | ❌ status animation only | ❌ completion-time reply bubble |
| Drag animation | **✅ run left/right or active frames, stops on release** | ❌ moves window only | ❌ moves window only | ❌ freezes 3 s after drag |
| Throw momentum | **None** | None | None | None (auto-walks) |
| Task timer / completion history | **✅ live elapsed + last 5** | ❌ | ❌ | ❌ |
| Sizing | **Right-click presets + scroll 40–150%** | Settings page | Settings page | Settings page, 0.4–2.5× |
| Settings / multiple pets / market | ❌ focused single pet | ✅ settings, multi-pet | ✅ settings | ✅ market, auto-walk |
| Petdex import | ✅ importer script | ✅ in UI | ✅ | ✅ market |

> Comparison reflects the projects' READMEs and source as of 2026-12-17; check each repository for current details. They paved the way and are worth a look.

## How it works

```mermaid
flowchart LR
    DSH[DSH Host] -->|session status| Bridge[index.js<br/>Host bridge]
    Bridge -->|state.json| App[TaskPet.app<br/>Swift + AppKit]
    App --> Pet[Pet panel<br/>interactive]
    App --> Bubble[Bubble panel<br/>click-through]
    Pack[pet pack<br/>pet.json + sprite.png] --> App
```

- `index.js` — DSH Host plugin. Watches top-level session status, writes the latest user task to `~/.dsh/data/task-pet/state.json`, and owns the native process.
- `app/main.swift` — native AppKit app with two transparent, non-activating floating `NSPanel`s. The pet panel accepts mouse events; the bubble panel is fully click-through. Dragging maps pointer delta to window origin; there is no physics.
- `app/web/` — two WKWebView pages: the 8×9 sprite animation and the bubble.
- `resources/TaskPet.app` — the prebuilt app committed to the repo, so install needs no build step.
- Full design notes, state machine and drag/resize details: [docs/architecture.md](docs/architecture.md).

## For developers

- **Pet packs** — Codex / Petdex 8×9 (and 8×11) atlas contract; `scripts/import-pet.py` imports a Petdex slug, folder or zip. See [docs/pet-packs.md](docs/pet-packs.md).
- **State bridge** — any tool can write `~/.dsh/data/task-pet/state.json` to drive the task bubble, timer and completion history. `scripts/pet-state.py` is a convenience CLI. See [docs/extending.md](docs/extending.md).
- **Source and build** — MIT; `app/main.swift`, `app/web/`, `index.js` and `lib/task.js` are readable and editable. Rebuild with `bash app/build.sh`; test with `node --test`.
- **Contributions welcome** — keep it human-centred and macOS-first; extension notes are in [docs/extending.md](docs/extending.md).

## Build from source

```sh
git clone https://github.com/Lapis098/dsh-task-pet.git
cd dsh-task-pet

# 1. Build the native app into resources/TaskPet.app
bash app/build.sh

# 2. Run the tests
node --test

# 3. Run the app standalone (without DSH)
mkdir -p /tmp/task-pet-dev
printf '%s' '{"state":"running","summary":"正在处理「测试任务」","updatedAt":0}' > /tmp/task-pet-dev/state.json
TASK_PET_STATE=/tmp/task-pet-dev/state.json resources/TaskPet.app/Contents/MacOS/TaskPet

# 4. Preview the landing page locally
python3 -m http.server 8137 --directory docs
# open http://127.0.0.1:8137/
```

```text
dsh-task-pet/
├── index.js                # DSH Host bridge
├── client.js               # empty Client module (hot-reload compatibility)
├── lib/task.js             # prompt extraction / bubble copy (pure, tested)
├── cordis.patch.yml        # DSH bundle entry
├── app/
│   ├── main.swift          # native windows, drag, resize
│   ├── web/                # pet animation and bubble pages
│   ├── resources/pack/     # bundled pet pack (Blue Big Fat Fish)
│   └── build.sh
├── scripts/
│   ├── import-pet.py       # Petdex / Codex pack importer
│   └── make_assets.py      # README banner, GIFs, screenshot
├── docs/                   # interactive landing page (GitHub Pages)
├── resources/TaskPet.app   # prebuilt app (committed)
├── docs/                   # architecture, packs, troubleshooting
├── tests/                  # node:test suite
└── assets/
```

## Known limits

- **macOS only** — the native window uses AppKit / WKWebView; Windows/Linux are not planned.
- **One pet at a time** — see the community projects above for multi-pet setups.
- **Task text is capped** — the bubble shows up to 3 lines and uses the latest direct user prompt.
- **Completion history is local** — the last 5 entries live in the `local.dsh.task-pet` defaults; clearing them is permanent.
- **Timer starts at the latest prompt** — if the plugin starts mid-task, elapsed time is backfilled from that prompt's timestamp.
- **Top-level sessions only** — subagents do not trigger the bubble.
- **Not a chat client** — no conversation or history UI.
- **No dedicated settings page** — size/position live in the right-click menu and scroll gesture.
- **Bundled art is an example** — the Blue Big Fat Fish fan art is not MIT-licensed; see below.

## Roadmap

Possible next steps, not commitments:

- [ ] Optional sound or mute
- [ ] Drag a zip onto the pet to import
- [ ] Optional menu-bar icon / launch at login
- [ ] Multi-task bubble for concurrent top-level sessions
- [ ] Export or summarize completion history

Open an [issue](https://github.com/Lapis098/dsh-task-pet/issues) with ideas, or see [CONTRIBUTING.md](CONTRIBUTING.md).

## License & credits

- **Code**: MIT — see [LICENSE](LICENSE).
- **Bundled pet pack (Blue Big Fat Fish)**: DeepSeek fan-art personification, **not an official character**, **not** covered by the MIT license. Source: [Petdex · deepseek-2](https://petdex.dev/pets/deepseek-2), submitted by **dengqingnian**. All rights remain with the original artist and the relevant rights holders. It is included only as an attributed, replaceable demo; it will be removed promptly on a rights-holder request. See [NOTICE.md](NOTICE.md).
- **Atlas convention**: Codex / Petdex 8×9 (and 8×11) desktop pet format.
- **Thanks**: [ysyyhhh/dsh-pet](https://github.com/ysyyhhh/dsh-pet), [sereinmono/dsh-desktop-pet](https://github.com/sereinmono/dsh-desktop-pet), [NattoCB/dsh-plugin-petdex-market](https://github.com/NattoCB/dsh-plugin-petdex-market), [Petdex](https://petdex.dev/) and [Codex](https://github.com/openai/codex) desktop pet conventions. No code was copied; thanks for mapping the road.

---

<p align="center"><sub>A small desktop pet for DeepSeek Harness · Made on a Mac, for the Mac.</sub></p>
