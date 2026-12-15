// Text as SVG outlines. Reads bricolage.json (made by tools/extract-glyphs.py) and
// lays out a string with kerning, so no font has to exist where the SVG is shown.
import { readFileSync } from 'node:fs'
// One decimal is plenty for outlines drawn at 12 to 120 px. Leading zeros are dropped (".5").
const r1 = (n) => Math.round(n * 10) / 10
const fmt = (n) => {
  const r = r1(n)
  return r === 0 ? '0' : String(r).replace(/^(-?)0\./, '$1.')
}

const font = JSON.parse(readFileSync(new URL('./bricolage.json', import.meta.url), 'utf8'))
const TOKEN = /([MLHVCQZ])|(-?\d+(?:\.\d+)?)/g

// Joins path tokens with the fewest separators: none around letters, a space between two
// numbers unless the second one starts with a minus sign.
const join = (parts) =>
  parts.reduce((s, p) => {
    if (!s) return p
    const letter = /^[a-zA-Z]/.test(p) || /[a-zA-Z]$/.test(s)
    return s + (letter || p.startsWith('-') ? '' : ' ') + p
  }, '')

/**
 * Scales a glyph outline (font units, y already flipped) and moves it to (dx, dy).
 * Each contour starts with an absolute M at the final position; everything after it is
 * relative and computed from glyph-local coordinates, so the same letter at the same size
 * always produces the same string. That is what lets gzip fold the repeated letters.
 */
function place(d, scale, dx, dy) {
  const tokens = [...d.matchAll(TOKEN)].map((m) => m[1] ?? Number(m[2]))
  const out = []
  let i = 0
  let last = ''
  let cx = 0
  let cy = 0
  let sx = 0
  let sy = 0
  const pt = () => {
    const x = r1(tokens[i++] * scale)
    const y = r1(tokens[i++] * scale)
    return [x, y]
  }
  const emit = (cmd, nums) => {
    if (cmd !== last || cmd === 'M') out.push(cmd)
    last = cmd
    out.push(...nums.map(fmt))
  }
  const run = (cmd) => {
    if (cmd === 'M') {
      const [x, y] = pt()
      emit('M', [x + dx, y + dy])
      ;[cx, cy, sx, sy] = [x, y, x, y]
    } else if (cmd === 'L') {
      const [x, y] = pt()
      emit('l', [x - cx, y - cy])
      ;[cx, cy] = [x, y]
    } else if (cmd === 'H') {
      const x = r1(tokens[i++] * scale)
      emit('h', [x - cx])
      cx = x
    } else if (cmd === 'V') {
      const y = r1(tokens[i++] * scale)
      emit('v', [y - cy])
      cy = y
    } else if (cmd === 'C') {
      const a = pt(), b = pt(), c = pt()
      emit('c', [a[0] - cx, a[1] - cy, b[0] - cx, b[1] - cy, c[0] - cx, c[1] - cy])
      ;[cx, cy] = c
    } else if (cmd === 'Q') {
      const a = pt(), b = pt()
      emit('q', [a[0] - cx, a[1] - cy, b[0] - cx, b[1] - cy])
      ;[cx, cy] = b
    }
  }
  while (i < tokens.length) {
    const cmd = tokens[i++]
    if (cmd === 'Z') {
      emit('z', [])
      ;[cx, cy] = [sx, sy]
      continue
    }
    run(cmd)
    // SVGPathPen drops the letter when a command repeats ("M1 0 125 -262" = M then L).
    const repeat = cmd === 'M' ? 'L' : cmd
    while (typeof tokens[i] === 'number') run(repeat)
  }
  return join(out)
}

function glyphFor(inst, ch) {
  return inst.glyphs[ch] ?? inst.glyphs['?']
}

/** Width in px of `str` at `size`, with kerning and tracking (em fraction). */
export function measure(instance, str, size, tracking = 0) {
  const inst = font.instances[instance]
  const scale = size / font.upm
  let w = 0
  const chars = [...str]
  chars.forEach((ch, i) => {
    const g = glyphFor(inst, ch)
    const next = chars[i + 1]
    w += g.a + (next ? (inst.kern[ch + next] ?? 0) : 0) + tracking * font.upm
  })
  return w * scale - tracking * size
}

/**
 * One SVG path `d` for the string. Anchor 'start' | 'middle' | 'end' decides how x is read.
 * Returns { d, width }.
 */
export function textPath(instance, str, { x = 0, y = 0, size = 16, tracking = 0, anchor = 'start' } = {}) {
  const inst = font.instances[instance]
  const scale = size / font.upm
  const width = measure(instance, str, size, tracking)
  let pen = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x
  const chars = [...str]
  let d = ''
  chars.forEach((ch, i) => {
    const g = glyphFor(inst, ch)
    if (g.d) d += place(g.d, scale, pen, y)
    const next = chars[i + 1]
    pen += (g.a + (next ? (inst.kern[ch + next] ?? 0) : 0) + tracking * font.upm) * scale
  })
  return { d, width }
}

/** Greedy word wrap into at most `maxLines` lines; the last one is truncated if needed. */
export function wrap(instance, str, size, maxWidth, maxLines = 3) {
  const lines = []
  let line = ''
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (!line || measure(instance, next, size) <= maxWidth) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const rest = lines.slice(maxLines - 1).join(' ')
  return [...lines.slice(0, maxLines - 1), truncate(instance, rest, size, maxWidth)]
}

/** Size that makes `str` exactly `targetWidth` wide. */
export function fitSize(instance, str, targetWidth, tracking = 0) {
  return (targetWidth / measure(instance, str, 100, tracking)) * 100
}

/** Cuts the string with an ellipsis until it fits `maxWidth`. */
export function truncate(instance, str, size, maxWidth) {
  if (measure(instance, str, size) <= maxWidth) return str
  let s = str
  while (s.length > 1 && measure(instance, s + '...', size) > maxWidth) s = s.slice(0, -1)
  // Prefer to stop at a word boundary instead of mid-word.
  const cut = s.lastIndexOf(' ')
  if (cut > s.length * 0.6) s = s.slice(0, cut)
  return s.replace(/[\s,.;:]+$/, '') + '...'
}
