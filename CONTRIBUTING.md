# Contributing

Thanks for taking a look at DSH Task Pet.

## Development

Requirements: macOS 13+, Xcode Command Line Tools, Node 22+ (only for tests),
and Python 3 with Pillow if you regenerate assets or import packs.

```sh
# build the native app into resources/TaskPet.app
bash app/build.sh

# run the unit tests
node --test

# optional: regenerate banner, GIFs and screenshot (Pillow + system fonts)
python3 scripts/make_assets.py
```

You can run the app standalone while iterating:

```sh
mkdir -p /tmp/task-pet-dev
printf '%s' '{"state":"running","summary":"正在处理「测试任务」","updatedAt":0}' > /tmp/task-pet-dev/state.json
TASK_PET_STATE=/tmp/task-pet-dev/state.json resources/TaskPet.app/Contents/MacOS/TaskPet
```

Write `{"state":"completed",...}` to that file to preview the completion wave
and bubble.

## Pull requests

- Keep the macOS focus; cross-platform backends are out of scope for now.
- Add or update a test when changing prompt extraction, formatting or pack
  metadata.
- Run `node --test` and `bash app/build.sh` before opening a PR.
- Include a screenshot/GIF for visible behavior changes.
- Do not add third-party art without clear redistribution permission.

## Reporting bugs

Open an issue with your macOS and DSH versions, steps to reproduce, and (if
possible) a screenshot. The bug template asks for the details we need.
