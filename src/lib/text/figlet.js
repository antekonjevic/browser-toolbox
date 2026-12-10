// Draws text in large letters made of characters, the way FIGlet does: each
// letter is a small picture, and the pictures are pushed together as far as
// the font allows.
import { FONTS, GLYPH_CODES } from './figlet-fonts.js'
import { splitLines } from './lines.js'

// How a font lets two letters share a column, as FIGlet numbers the rules.
const EQUAL = 1
const LOWLINE = 2
const HIERARCHY = 4
const PAIR = 8
const BIG_X = 16
const HARDBLANK = 32
const FIT = 64
const SMUSH = 128

/** The ways to set letters next to each other: { value, label }. */
export const LAYOUTS = [
  { value: 'font', label: 'As the font is meant to look' },
  { value: 'smushed', label: 'Merged: letters share their edges' },
  { value: 'fitted', label: 'Fitted: letters touch' },
  { value: 'full', label: 'Full width: letters stand apart' },
]

const modeOf = (font, layout) =>
  ({
    font: font.layout & 255,
    smushed: (font.layout & 63) | SMUSH,
    fitted: FIT,
    full: 0,
  })[layout]

// Brackets and strokes from weakest to strongest: where two meet, the stronger stays.
const CLASSES = ['|', '/\\', '[]', '{}', '()', '<>']
const classOf = (char) => CLASSES.findIndex((members) => members.includes(char))

/**
 * The character two characters become when they share a place, or null when
 * they cannot. `narrow` says that one of the two letters is a single column
 * wide, which never merges.
 */
function smush(left, right, mode, hardblank, narrow) {
  if (left === ' ') return right
  if (right === ' ') return left
  if (narrow || !(mode & SMUSH)) return null
  if (!(mode & 63)) {
    // No rules: the later letter is drawn over the earlier one.
    if (left === hardblank) return right
    return right === hardblank ? left : right
  }
  if (left === hardblank || right === hardblank) {
    return mode & HARDBLANK && left === right ? left : null
  }
  if (mode & EQUAL && left === right) return left
  const [leftClass, rightClass] = [classOf(left), classOf(right)]
  if (mode & LOWLINE) {
    if (left === '_' && rightClass >= 0) return right
    if (right === '_' && leftClass >= 0) return left
  }
  if (mode & HIERARCHY && leftClass >= 0 && rightClass >= 0 && leftClass !== rightClass) {
    return leftClass > rightClass ? left : right
  }
  if (mode & PAIR && ['[]', '][', '{}', '}{', '()', ')('].includes(left + right)) return '|'
  if (mode & BIG_X) {
    if (left + right === '/\\') return '|'
    if (left + right === '\\/') return 'Y'
    if (left + right === '><') return 'X'
  }
  return null
}

/** How many columns the next letter can move into the line drawn so far. */
function overlap(rows, glyph, mode, hardblank, narrow) {
  if (!(mode & (SMUSH | FIT))) return 0
  let most = glyph[0].length
  rows.forEach((line, row) => {
    let end = line.length
    while (end > 0 && (end === line.length || line[end] === ' ')) end--
    const left = line[end]
    const start = glyph[row].search(/[^ ]/)
    const right = glyph[row][start]
    // The empty columns between the two, plus one when the edges can share a column.
    let room = (start < 0 ? glyph[row].length : start) + line.length - 1 - end
    if (left === undefined || left === ' ') room++
    else if (right !== undefined && smush(left, right, mode, hardblank, narrow) !== null) room++
    most = Math.min(most, room)
  })
  return most
}

const glyphs = new WeakMap()
/** The glyphs of a font by character, each as its rows. */
function glyphsOf(font) {
  if (!glyphs.has(font)) {
    glyphs.set(
      font,
      new Map(
        GLYPH_CODES.map((code, i) => [String.fromCharCode(code), font.glyphs[i].split('\n')]),
      ),
    )
  }
  return glyphs.get(font)
}

function drawLine(text, font, mode) {
  const known = glyphsOf(font)
  let rows = Array.from({ length: font.height }, () => '')
  let widthBefore = 0
  for (const char of text) {
    const glyph = known.get(char)
    if (!glyph) continue
    const width = glyph[0].length
    const shared = overlap(rows, glyph, mode, font.hardblank, widthBefore < 2 || width < 2)
    rows = rows.map((line, row) => {
      const cells = [...line]
      for (let i = 0; i < shared; i++) {
        const column = line.length - shared + i
        // Columns left of the line's start can only be blank ones of the letter.
        if (column >= 0) {
          cells[column] = smush(cells[column], glyph[row][i], mode, font.hardblank, false)
        }
      }
      return cells.join('') + glyph[row].slice(shared)
    })
    widthBefore = width
  }
  return rows.map((line) => line.replaceAll(font.hardblank, ' ').trimEnd())
}

/** The font with an id; the first font when there is none. */
export const fontOf = (id) => FONTS.find((font) => font.id === id) ?? FONTS[0]

/** The characters of a text that the fonts have no letter for, each once. */
export function unknownCharacters(text) {
  const known = glyphsOf(FONTS[0])
  return [...new Set(text)].filter((char) => !known.has(char) && !/[\r\n]/.test(char))
}

/**
 * The text in the letters of a font, each line of the text under the one
 * before; an empty line of text gives one empty line. Characters the font has
 * no letter for are left out. `layout` is one of LAYOUTS.
 */
export function drawWith(text, font, layout = 'font') {
  const mode = modeOf(font, layout)
  return splitLines(text)
    .flatMap((line) => (line === '' ? [''] : drawLine(line, font, mode)))
    .join('\n')
}

/** The same with a font of FONTS named by its id. */
export const drawText = (text, fontId, layout) => drawWith(text, fontOf(fontId), layout)

export { FONTS }
