import { readFileSync, readdirSync } from 'node:fs'
import { extname, join, resolve, relative } from 'node:path'
import { inflateSync } from 'node:zlib'

const root = resolve('..')
function forbidden(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  if (!max || d / max < 0.2 || !d) return false
  let h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = (h * 60 + 360) % 360
  return h >= 70 && h < 190
}
function hexColor(value) {
  let h = value.slice(1)
  if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join('')
  if (h.length !== 6 && h.length !== 8) return false
  if (h.length === 8 && h.slice(6) === '00') return false
  return forbidden(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)))
}
if (process.argv[2] === '--check-color') {
  const value = process.argv[3] ?? ''
  if (!/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) { console.error('Invalid color'); process.exit(2) }
  console.log(hexColor(value) ? 'Disallowed color' : 'Color allowed')
  process.exit(hexColor(value) ? 1 : 0)
}
function pngPixels(path) {
  const file = readFileSync(path)
  if (file.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error('Invalid PNG')
  let offset = 8, width, height, type, depth, interlace, palette, transparency, compressed = []
  while (offset < file.length) {
    const len = file.readUInt32BE(offset), kind = file.toString('ascii', offset + 4, offset + 8), data = file.subarray(offset + 8, offset + 8 + len)
    if (kind === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; type = data[9]; interlace = data[12] }
    if (kind === 'PLTE') palette = data
    if (kind === 'tRNS') transparency = data
    if (kind === 'IDAT') compressed.push(data)
    offset += len + 12
    if (kind === 'IEND') break
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type]
  if (depth !== 8 || interlace || !channels) throw Error('Unsupported PNG format; inspect manually')
  const raw = inflateSync(Buffer.concat(compressed)), stride = width * channels
  let previous = Buffer.alloc(stride), pos = 0, count = 0
  const paeth = (a,b,c) => { const p = a+b-c, da = Math.abs(p-a), db = Math.abs(p-b), dc = Math.abs(p-c); return da <= db && da <= dc ? a : db <= dc ? b : c }
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++], row = Buffer.alloc(stride)
    if (filter > 4) throw Error('Unsupported PNG filter')
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? row[x-channels] : 0, b = previous[x], c = x >= channels ? previous[x-channels] : 0
      row[x] = (raw[pos++] + (filter === 1 ? a : filter === 2 ? b : filter === 3 ? Math.floor((a+b)/2) : filter === 4 ? paeth(a,b,c) : 0)) & 255
    }
    for (let x = 0; x < stride; x += channels) {
      let r, g, b, alpha = 255
      if (type === 3) { const i = row[x]; if (!palette) throw Error('Missing palette'); [r,g,b] = palette.subarray(i*3, i*3+3); alpha = transparency?.[i] ?? 255 }
      else if (type === 0 || type === 4) { r = g = b = row[x]; if (type === 4) alpha = row[x+1] }
      else { [r,g,b] = row.subarray(x,x+3); if (type === 6) alpha = row[x+3] }
      if (alpha && forbidden(r,g,b)) count++
    }
    previous = row
  }
  return count
}
function walk(dir) { return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => { const path = join(dir, entry.name); return entry.isDirectory() ? walk(path) : [path] }) }
const files = [...walk(join(root, 'frontend/src')).filter((p) => !p.includes(`${process.platform === 'win32' ? '\\' : '/'}test${process.platform === 'win32' ? '\\' : '/'}`)), ...walk(join(root, 'frontend/public')), ...walk(join(root, 'docs')), join(root, 'frontend/index.html'), join(root, 'README.md')]
// TODO: Remove these legacy screenshot exceptions when the finished interface is recaptured.
const legacyScreenshots = new Set(['docs/screenshots/employee-explanation.png', 'docs/screenshots/employee-payslip.png', 'docs/screenshots/hr-payroll-runs.png', 'docs/screenshots/login.png'])
let failures = 0
for (const file of files) {
  const ext = extname(file).toLowerCase(), name = relative(root, file)
  try {
    if (ext === '.png' && legacyScreenshots.has(name.replaceAll('\\', '/'))) { console.log(`${name}: legacy screenshot temporarily excluded`) }
    else if (ext === '.png') { const n = pngPixels(file); if (n) { console.log(`${name}: ${n} green/teal pixels`); failures++ } }
    else if (['.css','.tsx','.ts','.svg','.html','.md'].includes(ext)) {
      const text = readFileSync(file, 'utf8')
      const colors = text.match(/#[\da-f]{3,8}\b/gi) ?? []
      const bad = [...new Set(colors.filter((c) => /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(c) && hexColor(c)))]
      if (bad.length) { console.log(`${name}: ${bad.join(', ')}`); failures++ }
    } else if (['.jpg','.jpeg','.webp','.gif'].includes(ext)) { console.log(`${name}: unsupported image format; inspect manually`); failures++ }
  } catch (error) { console.log(`${name}: ${error.message}`); failures++ }
}
console.log(failures ? `Palette audit: ${failures} file(s) require review.` : 'Palette audit passed.')
process.exitCode = failures ? 1 : 0
