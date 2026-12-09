// Code 39 (ISO/IEC 16388): capital letters, digits and seven symbols. Every
// character is five bars and four spaces, three of the nine wide; an asterisk
// starts and ends the symbol.
import { ToolError } from '#toolkit/tool-error.js'

const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*'
// Which of the nine elements are wide ("w"), bar first, for each character above.
const PATTERNS =
  'nnnwwnwnn wnnwnnnnw nnwwnnnnw wnwwnnnnn nnnwwnnnw wnnwwnnnn nnwwwnnnn nnnwnnwnw wnnwnnwnn nnwwnnwnn wnnnnwnnw nnwnnwnnw wnwnnwnnn nnnnwwnnw wnnnwwnnn nnwnwwnnn nnnnnwwnw wnnnnwwnn nnwnnwwnn nnnnwwwnn wnnnnnnww nnwnnnnww wnwnnnnwn nnnnwnnww wnnnwnnwn nnwnwnnwn nnnnnnwww wnnnnnwwn nnwnnnwwn nnnnwnwwn wwnnnnnnw nwwnnnnnw wwwnnnnnn nwnnwnnnw wwnnwnnnn nwwnwnnnn nwnnnnwnw wwnnnnwnn nwwnnnwnn nwnwnwnnn nwnwnnnwn nwnnnwnwn nnnwnwnwn nwnnwnwnn'.split(
    ' ',
  )

// A wide element is three modules; the gap between characters is one narrow space.
const WIDE = 3

function modules(char) {
  return Array.from(PATTERNS[CHARS.indexOf(char)], (width, i) =>
    (i % 2 === 0 ? '1' : '0').repeat(width === 'w' ? WIDE : 1),
  ).join('')
}

/** The text as Code 39 can hold it: capital letters, or a ToolError. */
export function code39Text(text) {
  const upper = text.toUpperCase()
  if (upper === '') throw new ToolError('Enter the text for the barcode.')
  const bad = Array.from(upper).find((char) => char === '*' || !CHARS.includes(char))
  if (bad !== undefined) {
    throw new ToolError(
      `Code 39 holds capital letters, digits, spaces and - . $ / + %; “${bad}” is not one of them. Code 128 holds more.`,
    )
  }
  return upper
}

/** The whole symbol as a string of modules: "1" is a bar, "0" a space. */
export function code39(text) {
  return Array.from(`*${code39Text(text)}*`, modules).join('0')
}
