# Changelog

## 1.1.0 — 2026-12-17

- Task timer: the running bubble shows live elapsed time; completion shows total
  duration (`startedAt` is taken from the latest direct user prompt event).
- Recent completions: the app records the last 5 finished tasks (time, title,
  duration) and shows them under right-click →「最近完成」, with a clear action.
- Context menu: open pet pack folder and reload the active pack without
  restarting DSH.
- Interactive landing page (`site/`, GitHub Pages) with a live web demo of the
  bubble, timer, drag animation, sizing and completion history.
- README and generated preview images refreshed in a clean, light style.
- Bubble window is slightly taller (300×178) to fit the timer line.

## 1.0.0 — 2026-12-17

First public release.

- Native macOS desktop pet (Swift + AppKit + WKWebView) with two non-activating
  panels: an interactive pet window and a click-through bubble window.
- Running-task bubble: shows the latest direct user prompt while a top-level DSH
  session runs; switches to a completion message for 10 seconds when it ends.
- Drag animation: left/right drags play run-left / run-right frames, vertical
  drags play the active frame; release stops instantly with no throw momentum.
- Resize: right-click presets 50–150%, Option/Command + scroll for continuous
  40–150% scaling, position and scale persisted.
- Small hit area covering only the rendered sprite (+2 px); click-through bubble.
- DSH Host bridge: spawns and reaps the pet with the plugin, ignores subagent
  sessions, and seeds already-running tasks on startup.
- Bundled Wakaba Mutsumi demo pack (credited; see NOTICE.md) plus a Petdex/Codex
  pack importer.
- Bilingual README, demo GIFs, architecture and pack docs, tests and CI.
