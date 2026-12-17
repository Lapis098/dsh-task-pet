import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function pngSize(path) {
  const bytes = readFileSync(path)
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG signature')
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

test('bundled pack metadata matches the spritesheet grid', () => {
  const pack = JSON.parse(readFileSync(join(root, 'app/resources/pack/pet.json'), 'utf8'))
  assert.equal(pack.columns, 8)
  assert.equal(pack.rows, 11)
  assert.ok(pack.cellWidth > 0 && pack.cellHeight > 0)
  const size = pngSize(join(root, 'app/resources/pack', pack.sprite))
  assert.equal(size.width, pack.cellWidth * pack.columns)
  assert.equal(size.height, pack.cellHeight * pack.rows)
  assert.equal(pack.displayName, '蓝色大肥鱼')
  assert.match(pack.source, /deepseek-2/)
})

test('built app is present for one-step installs', () => {
  const app = join(root, 'resources/TaskPet.app')
  assert.ok(existsSync(join(app, 'Contents/MacOS/TaskPet')), 'app executable')
  const plist = readFileSync(join(app, 'Contents/Info.plist'), 'utf8')
  assert.match(plist, /local\.dsh\.task-pet/)
  assert.ok(existsSync(join(app, 'Contents/Resources/web/pet.html')))
  assert.ok(existsSync(join(app, 'Contents/Resources/pack/pet.json')))
})

test('plugin manifest wires the bundle entry and macOS app', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, 'dsh-task-pet')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.match(readFileSync(join(root, 'cordis.patch.yml'), 'utf8'), /dsh-task-pet/)
  assert.match(readFileSync(join(root, 'index.js'), 'utf8'), /TaskPet\.app/)
})
