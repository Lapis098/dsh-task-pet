# Notice

## Code license

The source code in this repository — including the DSH plugin, the Swift/AppKit
app, build scripts, documentation and generated demo assets — is released under
the [MIT License](LICENSE).

## Bundled pet pack: Wakaba Mutsumi fan art

`app/resources/pack/` (and the copy bundled inside `resources/TaskPet.app`)
contains a fan-made pet pack for **Wakaba Mutsumi** (BanG Dream! / MyGO!!!!!):

- Pack name: **Mutsumi**, slug `mutsumi-2`
- Submitted to [Petdex](https://petdex.dev/pets/mutsumi-2) by **桜 八.**
- Original spritesheet: 8×9 Codex/Petdex atlas, cropped by this project for the
  desktop window.

This artwork is **not** covered by the MIT license. It is included as a
ready-to-run demo pack, with attribution, for personal desktop use. All rights
belong to the original artist and the rights holders of the underlying
character. If you are a rights holder and want it removed, please open an issue
or contact the repository owner and it will be taken down promptly.

You can replace the bundled pack with any pack you have the right to use via
`scripts/import-pet.py`; imported packs are stored outside the repository, in
`~/.dsh/data/task-pet/pack/`.

## Prior art and references

This project follows the Codex / Petdex 8×9 (and 8×11) pet atlas convention.
The following community projects were studied for product ideas and format
compatibility; none of their code is vendored here:

- [ysyyhhh/dsh-pet](https://github.com/ysyyhhh/dsh-pet) — DSH pet plugin, Windows/Linux
- [sereinmono/dsh-desktop-pet](https://github.com/sereinmono/dsh-desktop-pet) — DSH desktop pet, Windows/Linux
- [NattoCB/dsh-plugin-petdex-market](https://github.com/NattoCB/dsh-plugin-petdex-market) — Petdex market + native macOS renderer
- [Petdex](https://petdex.dev/) and [Codex](https://github.com/openai/codex) desktop pet conventions
