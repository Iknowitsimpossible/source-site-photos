import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../skills/source-site-photos/scripts/shortlist.mjs', import.meta.url))
// A one-pixel PNG fixture. The tests never use a network connection or an actual stock library.
const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

function sandbox(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'photo-test-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, 'photos'))
  const photo = (name) => writeFileSync(join(cwd, 'photos', name), Buffer.from(pixel, 'base64'))
  const output = (name) => readFileSync(join(cwd, 'review', name), 'utf8')
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args, '--out', 'review'], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, PEXELS_API_KEY: '' },
    })
  return { cwd, photo, output, run }
}

test('The board embeds local previews and the source list stays small', (t) => {
  const { photo, run, output } = sandbox(t)
  photo('b.png')
  photo('a.png')
  const result = run('--folder', 'photos', '--wide', '16:9', '--phone', '3:4', '--count', '1')
  assert.equal(result.status, 0, result.stderr)
  const manifest = JSON.parse(output('photos.json'))
  assert.equal(manifest.source, 'local')
  assert.equal(manifest.wide, '16:9')
  assert.equal(manifest.phone, '3:4')
  assert.deepEqual(
    manifest.pictures.map((p) => p.filename),
    ['a.png'],
  )
  assert.equal(manifest.pictures[0].data, undefined)
  assert.ok(output('index.html').includes('data:image/png;base64,' + pixel))
})

test('Headline text stays inside the board data, including HTML and dollar signs', (t) => {
  const { photo, run, output } = sandbox(t)
  photo('test.png')
  const headline = 'Tea </script> & coffee $&'
  const result = run('--folder', 'photos', '--headline', headline)
  assert.equal(result.status, 0, result.stderr)
  const html = output('index.html')
  assert.ok(!html.includes(headline))
  const data = html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)
  assert.equal(JSON.parse(data[1]).headline, headline)
})

test('A new review cannot overwrite an existing one', (t) => {
  const { photo, run, output } = sandbox(t)
  photo('image.png')
  assert.equal(run('--folder', 'photos').status, 0)
  const first = output('index.html')
  const second = run('--folder', 'photos', '--headline', 'New title')
  assert.notEqual(second.status, 0)
  assert.match(second.stderr, /new or empty/)
  assert.equal(output('index.html'), first)
})

test('Invalid files are skipped while valid photos are kept', (t) => {
  const { cwd, photo, run, output } = sandbox(t)
  writeFileSync(join(cwd, 'photos', 'bad.png'), 'plain text')
  photo('good.png')
  const result = run('--folder', 'photos')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stderr, /Skipped candidate bad\.png/)
  assert.deepEqual(
    JSON.parse(output('photos.json')).pictures.map((p) => p.filename),
    ['good.png'],
  )
})

test('Invalid options and a missing Pexels key produce no review files', (t) => {
  const { cwd, run } = sandbox(t)
  assert.match(run('--folder', 'photos', '--wide', '2:0').stderr, /ratio/)
  assert.match(run('--folder', 'photos', '--count', '13').stderr, /1 to 12/)
  assert.match(run('coffee', '--source', 'pexels').stderr, /PEXELS_API_KEY/)
  assert.deepEqual(readdirSync(join(cwd, 'review')), [])
})
