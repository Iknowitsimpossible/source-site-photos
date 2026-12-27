#!/usr/bin/env node
// Contact sheets for comparing existing photographs. No generation, no build step.
import { parseArgs } from 'node:util'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'

const WP = 'https://wordpress.org/photos/'
const PX = 'https://www.pexels.com/'
const MB = 1024 * 1024
const fail = (message) => {
  throw new Error(message)
}
const help = `
Create an offline photo comparison board using Node.js 22 or newer.
  node shortlist.mjs "coffee latte" --out work/coffee --headline "Slow mornings"
  node shortlist.mjs "baker hands" --source pexels --out work/baking
  node shortlist.mjs --folder work/approved --out work/local
Optional flags
  --count 6          1–12 candidates
  --wide 2:1         desktop width:height
  --phone 4:5        mobile width:height
  --headline "..."   show the actual copy in each crop
Sources
  wordpress          public WordPress Photo Directory, no key
  pexels             uses PEXELS_API_KEY from the environment
  --folder PATH      reads approved local JPG, PNG, WebP or AVIF files without any network calls
The output folder must be new or empty. Use it for private review only.
`
const esc = (s = '') =>
  String(s)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => (+n <= 0x10ffff ? String.fromCodePoint(Number(n)) : ''))
    .replace(
      /&(amp|quot|apos|lt|gt|hellip|nbsp);/g,
      (_, k) => ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', hellip: '…', nbsp: ' ' })[k],
    )
    .replace(/\s+/gu, ' ')
    .trim()
const words = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? []
const unique = (list) => [...new Set(list)]
function safeLink(s, hosts) {
  try {
    const u = new URL(s)
    if (u.protocol === 'https:' && hosts.includes(u.hostname) && !u.port && !u.username && !u.password)
      return u.href
  } catch {}
  return null
}
async function fetchBytes(url, cap, headers = {}) {
  const res = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(18000) })
  if (!res.ok) fail('HTTP ' + res.status + ' from ' + new URL(url).hostname)
  const bytes = []
  let size = 0
  for await (const b of res.body) {
    size += b.length
    if (size > cap) fail('Response exceeds the review size limit')
    bytes.push(b)
  }
  return Buffer.concat(bytes)
}
async function lookup(url, params, headers) {
  const bytes = await fetchBytes(url + '?' + new URLSearchParams(params), 6 * MB, headers)
  try {
    return JSON.parse(bytes.toString('utf8'))
  } catch {
    fail('The photo service returned invalid metadata')
  }
}
function photoURL(r) {
  return { wordpress: ['pd.w.org', 'wordpress.org'], pexels: ['images.pexels.com'] }[r]
}
async function wordpress(q, n) {
  const route = WP + 'wp-json/wp/v2/'
  const terms = unique(words(q))
  let tag
  // A single word can also occur inside unrelated words. Prefer the catalog tag.
  if (terms.length === 1 && /^[a-z0-9]+$/.test(terms[0])) {
    const matches = await lookup(route + 'photo-tags', { slug: terms[0], _fields: 'id,slug,count' })
    tag = matches.find((t) => t.slug === terms[0] && t.count > 0)
  }
  const params = { per_page: Math.min(24, Math.max(12, n * 2)), _embed: 'author,wp:featuredmedia' }
  const rows = await lookup(route + 'photos', {
    ...params,
    ...(tag ? { 'photo-tags': tag.id } : { search: q, orderby: 'relevance' }),
  })
  const results = []
  for (const row of rows) {
    const media = row._embedded?.['wp:featuredmedia']?.[0]
    const details = media?.media_details
    const page = safeLink(row.link, ['wordpress.org'])
    const original = safeLink(media?.source_url, photoURL('wordpress'))
    const preview = safeLink(
      details?.sizes?.large?.source_url ??
        details?.sizes?.medium_large?.source_url ??
        row['photo-thumbnail-url'],
      photoURL('wordpress'),
    )
    if (!page || !preview || !original || !details?.width || !details.height) continue
    const description = esc(row.content?.rendered || row.title?.rendered)
    const tags = (row.class_list ?? []).filter((v) => v.startsWith('photo_tag-')).map((v) => v.slice(10))
    const tokens = new Set(words([description, ...tags].join(' ')))
    const score = terms.filter((t) => tokens.has(t)).length
    if (!tag && !score && terms.every((t) => /^[a-z0-9]+$/.test(t))) continue
    results.push({
      id: row.id,
      description,
      page,
      preview,
      original,
      photographer: esc(row._embedded?.author?.[0]?.name),
      width: details.width,
      height: details.height,
      license: 'CC0',
      terms: WP + 'license/',
      score,
    })
  }
  return results.sort((a, b) => b.score - a.score).map(({ score, ...item }) => item)
}
async function pexels(q, n) {
  const key = process.env.PEXELS_API_KEY
  if (!key)
    fail(
      'Pexels requires PEXELS_API_KEY. Use the WordPress source or browse Pexels manually if no key is configured.',
    )
  const { photos } = await lookup(
    'https://api.pexels.com/v1/search',
    { query: q, per_page: Math.min(n + 3, 15) },
    { Authorization: key },
  )
  return photos
    .map((p) => ({
      id: p.id,
      description: p.alt || '',
      page: safeLink(p.url, ['www.pexels.com', 'pexels.com']),
      preview: safeLink(p.src?.large, photoURL('pexels')),
      original: safeLink(p.src?.original, photoURL('pexels')),
      photographer: p.photographer,
      width: p.width,
      height: p.height,
      license: 'Pexels',
      terms: PX + 'license/',
    }))
    .filter((p) => p.page && p.original && p.preview)
}
async function local(folder) {
  return (await readdir(folder, { withFileTypes: true }))
    .filter((e) => e.isFile() && /\.(?:png|jpe?g|webp|avif)$/i.test(e.name))
    .map((e) => ({ id: e.name, description: e.name, filename: e.name, license: 'Check project rights' }))
    .sort((a, b) => a.id.localeCompare(b.id))
}
function format(b) {
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return 'jpeg'
  if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png'
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  if (/^ftypavi[fs]/.test(b.toString('ascii', 4, 12))) return 'avif'
  fail('Not a supported photo')
}
function ratio(s) {
  const m = s.match(/^(\d{1,4}):(\d{1,4})$/)
  if (!m || +m[2] === 0 || m[1] / m[2] < 0.25 || m[1] / m[2] > 5) fail('Use a ratio such as 16:9 or 4:5')
  return s
}
async function main() {
  const { values: v, positionals: args } = parseArgs({
    options: {
      out: { type: 'string' },
      source: { type: 'string' },
      folder: { type: 'string' },
      count: { type: 'string', default: '6' },
      headline: { type: 'string', default: '' },
      wide: { type: 'string', default: '2:1' },
      phone: { type: 'string', default: '4:5' },
      help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: true,
  })
  if (v.help) return console.log(help)
  if (!v.out) fail('Choose a scratch directory with --out. See --help.')
  const source = v.folder ? 'local' : v.source || 'wordpress'
  if (v.folder && (v.source || args.length))
    fail('Use --folder by itself without a query or online provider.')
  if (!v.folder && !['wordpress', 'pexels'].includes(source)) fail('Source must be wordpress or pexels.')
  const query = v.folder ? 'Your photos' : args.join(' ').trim()
  if (!query || query.length > 160) fail('Provide a short, non-sensitive photo search query.')
  const count = Number(v.count)
  if (!Number.isInteger(count) || count < 1 || count > 12) fail('Choose 1 to 12 candidates.')
  const wide = ratio(v.wide),
    phone = ratio(v.phone)
  const out = resolve(v.out)
  await mkdir(out, { recursive: true, mode: 0o700 })
  if ((await readdir(out)).length) fail('Use a new or empty directory to avoid overwriting work.')
  const rows = v.folder
    ? await local(v.folder)
    : source === 'wordpress'
      ? await wordpress(query, count)
      : await pexels(query, count)
  const pictures = [],
    used = new Set()
  for (const row of rows) {
    if (pictures.length === count) break
    if (used.has(row.id)) continue
    used.add(row.id)
    try {
      let b
      if (v.folder) {
        const file = join(v.folder, row.filename)
        if ((await stat(file)).size > 15 * MB) fail('Local photo exceeds 15 MB')
        b = await readFile(file)
      } else b = await fetchBytes(row.preview, 3 * MB)
      const data = 'data:image/' + format(b) + ';base64,' + b.toString('base64')
      pictures.push({ ...row, no: pictures.length + 1, data })
    } catch (e) {
      console.error('Skipped candidate ' + row.id + ' (' + e.message + ')')
    }
  }
  if (!pictures.length)
    fail(
      'No usable matches. Try a concrete two-word subject, a different library, or approved local photos.',
    )
  const board = { source, query, wide, phone, headline: v.headline, pictures }
  const template = await readFile(new URL('../assets/board.html', import.meta.url), 'utf8')
  const html = template.replace('/*PHOTO_BOARD_DATA*/', () =>
    JSON.stringify(board).replaceAll('<', '\\u003c'),
  )
  const plain = { ...board, pictures: pictures.map(({ data, ...photo }) => photo) }
  await writeFile(join(out, 'photos.json'), JSON.stringify(plain, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
  })
  await writeFile(join(out, 'index.html'), html, { flag: 'wx', mode: 0o600 })
  console.log('Review ' + pictures.length + ' photos in ' + join(out, 'index.html'))
  for (const p of pictures)
    console.log(p.no + '  ' + (p.photographer || p.filename || 'See source') + '  ' + (p.page || ''))
}
main().catch((err) => {
  console.error('Shortlist failed. ' + err.message)
  process.exitCode = 1
})
