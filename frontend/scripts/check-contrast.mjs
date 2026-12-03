import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// These are the text/background token combinations used in the current UI.
// Hard-coded colors, alpha blending, gradients, and browser-computed styles need a separate audit.
const pairs = [
  ['ink', 'cloud', 'page text'],
  ['ink', 'surface', 'surface and input text'],
  ['muted', 'surface', 'secondary text on cards'],
  ['muted', 'cloud', 'secondary text on cloud panels'],
  ['surface', 'navy', 'sidebar text'],
  ['surface', 'primary', 'primary button text'],
  ['surface', 'primary-dark', 'primary button hover text'],
  ['navy-soft', 'surface', 'secondary button text'],
  ['navy-soft', 'ice', 'badge text'],
  ['primary', 'surface', 'employee pagination text'],
]
const css = readFileSync(fileURLToPath(new URL('../src/tokens.css', import.meta.url)), 'utf8')
const colors = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[\da-f]{6})\s*;/gi)].map(([, name, color]) => [name, color]))
function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}
let failed = false
for (const [foreground, background, use] of pairs) {
  if (!colors[foreground] || !colors[background]) throw new Error(`Missing token in ${foreground}/${background}`)
  const [light, dark] = [luminance(colors[foreground]), luminance(colors[background])].sort((a, b) => b - a)
  const ratio = (light + 0.05) / (dark + 0.05)
  const pass = ratio >= 4.5
  failed ||= !pass
  console.log(`${pass ? 'PASS' : 'FAIL'} ${foreground} ${colors[foreground]} / ${background} ${colors[background]}: ${ratio.toFixed(2)}:1  ${use}`)
}
console.log('Scope: listed token combinations only; hard-coded colors and composited backgrounds are not audited.')
process.exitCode = failed ? 1 : 0
