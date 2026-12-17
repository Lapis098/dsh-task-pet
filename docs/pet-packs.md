# Pet packs

DSH Task Pet uses the same atlas convention as Codex desktop pets and Petdex
packs, but stores a small normalized copy in its own folder.

## Quick import

```sh
python3 -m pip install pillow
python3 scripts/import-pet.py <slug | folder | pack.zip>
```

Examples:

```sh
# From Petdex
python3 scripts/import-pet.py deepseek-2

# From a Codex/Petdex pack folder
python3 scripts/import-pet.py ~/.codex/pets/deepseek-2

# From an exported zip
python3 scripts/import-pet.py ~/Downloads/deepseek-2.zip
```

By default the pack is written to `~/.dsh/data/task-pet/pack/`, which takes
priority over the bundled pack. Restart the pet afterwards (toggle the plugin or
reopen DSH). Use `--name "My Pet"` to override the displayed name and `--output`
to write elsewhere.

## Source atlas

- Grid: **8 columns**, **9 rows** (8×11 packs are also accepted; the app reads
  `rows` from the pack metadata).
- Nominal cell: 192×208. Any uniform cell size is accepted; the importer
  computes it from the image dimensions.
- Rows used by the app:
  - `0` idle
  - `1` run right
  - `2` run left
  - `3` waving / completion
  - `7` running / active
- The importer takes the union of the alpha bounding boxes of those rows, adds
  2 px of margin, and crops every cell to the same rectangle. That is why the
  bundled Blue Big Fat Fish sheet uses 153×202 cells instead of 192×208: the transparent
  padding is removed, which also keeps the mouse hit area tight.

## Normalized pack layout

```text
~/.dsh/data/task-pet/pack/
├── pet.json
└── sprite.png
```

`pet.json`:

```json
{
  "id": "deepseek",
  "displayName": "蓝色大肥鱼",
  "description": "…",
  "sprite": "sprite.png",
  "cellWidth": 153,
  "cellHeight": 202,
  "columns": 8,
  "rows": 11,
  "author": "dengqingnian",
  "source": "https://petdex.dev/pets/deepseek-2"
}
```

A Codex `pet.json` (`spritesheetPath`, `displayName`, optionally 8×11) can be
passed straight to the importer. The generated pack metadata is what the app
reads; you do not need to convert manually.

## Bundled demo pack

The repository bundles the fan-made **蓝色大肥鱼** pack (Petdex slug
`deepseek-2`, submitted by dengqingnian; a community DeepSeek personification,
not an official character) so the plugin works immediately after install. It
is **not** MIT licensed; see [NOTICE.md](../NOTICE.md). Replace it with
`scripts/import-pet.py` if you want a different pet or need to redistribute
under another license.

## Licensing your own pack

Only publish a pack if you created the art or have permission to redistribute
it. Petdex hosts fan-submitted art and does not claim rights to the underlying
IP; the original rights holders' terms still apply.
