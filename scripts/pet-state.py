#!/usr/bin/env python3
"""Drive DSH Task Pet from any script or tool.

Writes the same tiny state file the DSH Host bridge writes. The running pet app
polls it, so you can show a task + live timer or a completion message without
integrating with DSH itself.

Examples:
    python3 scripts/pet-state.py "做发布页" --elapsed 12
    python3 scripts/pet-state.py "做发布页" --state completed --elapsed 18
    python3 scripts/pet-state.py --state idle

Note: while the DSH plugin is active, its own writes win. This is intended for
standalone demos, tests and third-party integrations.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path


def state_dir() -> Path:
    home = os.environ.get("DSH_HOME")
    base = Path(home).expanduser() if home else Path.home() / ".dsh"
    return base / "data" / "task-pet"


def build(args: argparse.Namespace) -> dict:
    now = int(time.time() * 1000)
    if args.state == "idle":
        return {"state": "idle", "sessionId": "", "title": "", "task": "", "summary": "", "startedAt": 0, "updatedAt": now}
    task = (args.task or "").strip()
    if not task:
        sys.exit("Provide a task text (or --state idle).")
    started = int(now - max(0, args.elapsed) * 1000)
    if args.state == "completed":
        summary = f"「{task}」这一轮结束啦！"
    else:
        summary = f"正在处理「{task}」"
    return {
        "state": args.state,
        "sessionId": args.session or "external",
        "title": task,
        "task": task,
        "summary": summary,
        "startedAt": started,
        "updatedAt": now,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Write a state for DSH Task Pet")
    parser.add_argument("task", nargs="?", help="task text shown in the bubble")
    parser.add_argument("--state", choices=["running", "completed", "idle"], default="running")
    parser.add_argument("--elapsed", type=float, default=0, help="seconds already elapsed (for the timer)")
    parser.add_argument("--session", default="external", help="optional session id")
    parser.add_argument("--dir", default=str(state_dir()), help="state directory")
    parser.add_argument("--dry-run", action="store_true", help="print JSON instead of writing")
    args = parser.parse_args()

    payload = build(args)
    if args.dry_run:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return
    directory = Path(args.dir).expanduser()
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / "state.json"
    temp = directory / f".state-{os.getpid()}.tmp"
    temp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    temp.replace(target)
    print(f"wrote {target}: {payload['state']} / {payload['summary']}")


if __name__ == "__main__":
    main()
