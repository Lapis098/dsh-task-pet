# Troubleshooting

## The pet does not appear

1. Confirm the plugin is enabled for your profile. In DSH Desktop: plugin
   settings → enable **DSH Task Pet**; or check `~/.dsh/profiles/desktop/package.json`
   lists `dsh-task-pet` in `dsh.profile.bundles`.
2. macOS only: the native window is built for macOS 13+. On Windows/Linux the
   Host half loads but no window is spawned.
3. Check `~/.dsh/data/task-pet/pet.lock`; a stale second instance exits without
   a window. Kill any leftover `TaskPet` process and restart DSH.
4. Check the state file exists: `cat ~/.dsh/data/task-pet/state.json`.
   If it says `idle`, start a DSH task or send a message.
5. Try the app manually from the repository root to see errors:

   ```sh
   TASK_PET_STATE=/tmp/task-pet-test.json \
     resources/TaskPet.app/Contents/MacOS/TaskPet
   ```

## The bubble is missing or does not hide

- The bubble appears only for a top-level session, and hides 10 seconds after a
  completion. Subagent sessions are ignored by design.
- The bubble window is click-through; it never receives the mouse, so clicking
  it will not focus or dismiss it.
- The text comes from the latest direct human prompt. If a session starts
  without a direct prompt (for example a synthetic injection), the fallback is
  the session title.

## The pet moved to a weird place / off screen

Right-click → **重置位置和大小**, or run:

```sh
defaults delete local.dsh.task-pet
```

and restart the pet. Position and scale are clamped to the visible frame when
restored.

## Dragging feels wrong

DSH Task Pet intentionally has **no momentum**: the window follows
`startOrigin + (mouse - startMouse)` only. If the pet seems to drift, another
window manager or accessibility tool is likely moving it. Check that no second
`TaskPet` process is running.

## Timer / history looks wrong

- The timer starts from the latest direct user prompt event. If the plugin was
  enabled mid-task, elapsed time is backfilled from that prompt's timestamp.
- Only completions observed while the app is running are added to「最近完成」.
  The list is capped at 5 and lives under `local.dsh.task-pet` (`pet.history`).
- To reset it: right-click → 最近完成 → 清空记录, or
  `defaults delete local.dsh.task-pet pet.history`.

## Changing the pet

```sh
python3 scripts/import-pet.py <slug | folder | zip>
```

then right-click the pet →「重新载入宠物包」(or reopen DSH). See [pet-packs.md](pet-packs.md).

## macOS permissions

The pet uses normal AppKit windows and does not need Accessibility or Screen
Recording permission. It does not read keyboard input, does not activate and
does not show a Dock icon. If you build from source, Xcode Command Line Tools
are required (`xcode-select --install`).

## Uninstall

```sh
dsh plugin --profile desktop remove dsh-task-pet
```

The pet process exits with the plugin. User packs under
`~/.dsh/data/task-pet/` are kept; remove that directory if you want a clean
uninstall. The app stores preferences under the `local.dsh.task-pet` defaults
domain.
