// International Morse code (ITU-R M.1677-1), letters, digits and punctuation.
import { ToolError } from '#toolkit/tool-error.js'

const CODES = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  "'": '.----.',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  '&': '.-...',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  _: '..--.-',
  '"': '.-..-.',
  $: '...-..-',
  '@': '.--.-.',
}
const LETTERS = new Map(Object.entries(CODES).map(([char, code]) => [code, char]))

const listOf = (chars) => [...new Set(chars)].map((char) => `“${char}”`).join(', ')

/** Letters separated by spaces, words by " / ". */
export function toMorse(text) {
  const words = text.trim().toUpperCase().split(/\s+/).filter(Boolean)
  const unknown = words
    .join('')
    .split('')
    .filter((char) => !CODES[char])
  if (unknown.length > 0) throw new ToolError(`Morse code has no symbol for ${listOf(unknown)}.`)
  return words.map((word) => [...word].map((char) => CODES[char]).join(' ')).join(' / ')
}

/**
 * Reads dots and dashes (also ·, •, −, – and _). Letters are separated by
 * spaces; words by a slash, a pipe or three or more spaces.
 */
export function fromMorse(text) {
  const clean = text
    .trim()
    .replace(/[·•∙]/g, '.')
    .replace(/[−–—_]/g, '-')
  if (clean === '') return ''
  return clean
    .split(/\s*[/|]\s*|\s{3,}|\n+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split(/\s+/)
        .map((code) => {
          const char = LETTERS.get(code)
          if (!char) throw new ToolError(`“${code}” is not a Morse code letter.`)
          return char
        })
        .join(''),
    )
    .join(' ')
}
