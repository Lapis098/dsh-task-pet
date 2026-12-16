#!/usr/bin/env python3
"""Import a Codex / Petdex pet pack for DSH Task Pet.

Accepted inputs:
  * a Petdex slug (downloads the pack from petdex.dev)
  * a local Codex pet folder containing pet.json + spritesheet
  * a local .zip exported by Codex or Petdex

The imported pack is written to ~/.dsh/data/task-pet/pack by default.
Requires Pillow:  python3 -m pip install pillow
"""
from __future__ import annotations

import argparse
import io
import json
import shutil
import sys
import tempfile
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("This script needs Pillow. Install it with: python3 -m pip install pillow")

PETDEX_API = "https://petdex.dev"
MANIFEST_URL = f"{PETDEX_API}/api/manifest"
SEARCH_URL = f"{PETDEX_API}/api/pets/search?q="
HEADERS = {"User-Agent": "dsh-task-pet-importer", "Accept": "application/json"}
DEFAULT_OUTPUT = Path.home() / ".dsh" / "data" / "task-pet" / "pack"
COLS = 8
USED_ROWS = (0, 1, 2, 3, 7)  # idle, run-right, run-left, waving, running


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=45) as response:
        return json.loads(response.read().decode("utf-8"))


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": HEADERS["User-Agent"]})
    with urllib.request.urlopen(req, timeout=120) as response:
        return response.read()


def resolve_slug(slug: str) -> dict:
    data = fetch_json(SEARCH_URL + urllib.parse.quote(slug))
    pets = data.get("pets") if isinstance(data, dict) else data
    if not pets:
        pets = fetch_json(MANIFEST_URL).get("pets", [])
    matches = [p for p in pets if p.get("slug") == slug]
    if not matches:
        matches = [p for p in pets if p.get("slug", "").startswith(slug)]
    if not matches:
        sys.exit(f"Petdex slug not found: {slug}")
    return matches[0]


def load_manifest_and_sprite(source: str, workdir: Path):
    """Return (pet.json dict, spritesheet bytes, attribution dict)."""
    path = Path(source).expanduser()
    if path.exists():
        if path.is_dir():
            base = path
            manifest_path = base / "pet.json"
            if not manifest_path.exists():
                sys.exit(f"No pet.json in {base}")
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            sheet_name = manifest.get("spritesheetPath") or manifest.get("sprite") or "spritesheet.webp"
            sheet_path = base / sheet_name
            if not sheet_path.exists():
                for candidate in base.iterdir():
                    if candidate.suffix.lower() in {".webp", ".png", ".gif"}:
                        sheet_path = candidate
                        break
            if not sheet_path.exists():
                sys.exit(f"No spritesheet found in {base}")
            return manifest, sheet_path.read_bytes(), {}
        if path.suffix.lower() == ".zip":
            with zipfile.ZipFile(path) as archive:
                archive.extractall(workdir)
            manifest_path = next(workdir.rglob("pet.json"), None)
            if manifest_path is None:
                sys.exit("Zip has no pet.json")
            manif = json.loads(manifest_path.read_text(encoding="utf-8"))
            sheet_name = manif.get("spritesheetPath") or "spritesheet.webp"
            sheet_path = manifest_path.parent / sheet_name
            if not sheet_path.exists():
                sheet_path = next((p for p in manifest_path.parent.iterdir() if p.suffix.lower() in {".webp", ".png"}), None)
            if sheet_path is None:
                sys.exit("Zip has no spritesheet")
            return manif, sheet_path.read_bytes(), {}

    meta = resolve_slug(source)
    petjson = fetch_json(meta["petJsonUrl"])
    sprite = fetch_bytes(meta["spritesheetUrl"])
    attribution = {
        "author": meta.get("submittedBy", ""),
        "source": f"{PETDEX_API}/pets/{meta['slug']}",
    }
    return petjson, sprite, attribution


def crop_pack(manifest: dict, sprite: bytes, attribution: dict, outdir: Path, name_override: str | None):
    image = Image.open(io.BytesIO(sprite)).convert("RGBA")
    width, height = image.size
    if width % COLS != 0:
        sys.exit(f"Spritesheet width {width} is not divisible by {COLS}")
    cell_w = width // COLS
    rows = 9
    if height % 9 == 0 and abs((height // 9) / cell_w - 208 / 192) < 0.08:
        rows = 9
    elif height % 11 == 0 and abs((height // 11) / cell_w - 208 / 192) < 0.08:
        rows = 11
    else:
        rows = round(height / cell_w)
    cell_h = height // rows
    if cell_h * rows != height:
        sys.exit(f"Spritesheet height {height} does not fit {rows} rows of {cell_w}px cells")

    # Union alpha bounds of the rows the app actually plays, plus a small margin.
    x0, y0, x1, y1 = cell_w, cell_h, 0, 0
    for row in USED_ROWS:
        if row >= rows:
            continue
        for col in range(COLS):
            cell = image.crop((col * cell_w, row * cell_h, (col + 1) * cell_w, (row + 1) * cell_h))
            bbox = cell.getbbox()
            if bbox is None:
                continue
            x0, y0 = min(x0, bbox[0]), min(y0, bbox[1])
            x1, y1 = max(x1, bbox[2]), max(y1, bbox[3])
    if x1 <= x0 or y1 <= y0:
        sys.exit("Spritesheet is empty")
    margin = 2
    x0, y0 = max(0, x0 - margin), max(0, y0 - margin)
    x1, y1 = min(cell_w, x1 + margin), min(cell_h, y1 + margin)
    out_w, out_h = x1 - x0, y1 - y0

    sheet = Image.new("RGBA", (COLS * out_w, rows * out_h), (0, 0, 0, 0))
    for row in range(rows):
        for col in range(COLS):
            cell = image.crop((col * cell_w + x0, row * cell_h + y0, col * cell_w + x1, row * cell_h + y1))
            sheet.paste(cell, (col * out_w, row * out_h))

    outdir.mkdir(parents=True, exist_ok=True)
    sheet.save(outdir / "sprite.png")
    normalized = {
        "id": manifest.get("id") or "custom",
        "displayName": name_override or manifest.get("displayName") or manifest.get("id") or "Pet",
        "description": manifest.get("description", ""),
        "sprite": "sprite.png",
        "cellWidth": out_w,
        "cellHeight": out_h,
        "columns": COLS,
        "rows": rows,
    }
    normalized.update({k: v for k, v in attribution.items() if v})
    (outdir / "pet.json").write_text(json.dumps(normalized, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return normalized


def main():
    parser = argparse.ArgumentParser(description="Import a pet pack for DSH Task Pet")
    parser.add_argument("source", help="Petdex slug, local pet folder, or .zip file")
    parser.add_argument("--output", default=str(DEFAULT_OUTPUT), help=f"output pack folder (default: {DEFAULT_OUTPUT})")
    parser.add_argument("--name", help="override the displayed pet name")
    args = parser.parse_args()

    outdir = Path(args.output).expanduser()
    with tempfile.TemporaryDirectory() as tmp:
        manifest, sprite, attribution = load_manifest_and_sprite(args.source, Path(tmp))
        result = crop_pack(manifest, sprite, attribution, outdir, args.name)
    print(f"Imported {result['displayName']} -> {outdir}")
    print(f"  cell {result['cellWidth']}x{result['cellHeight']}, grid {result['columns']}x{result['rows']}")
    print("Restart the pet (toggle the plugin or reopen DSH) to see it.")


if __name__ == "__main__":
    main()
