// The NATO phonetic alphabet, in the ICAO spelling (Alfa, Juliett).
import { ToolError } from '#toolkit/tool-error.js'

const WORDS = {
  A: 'Alfa',
  B: 'Bravo',
  C: 'Charlie',
  D: 'Delta',
  E: 'Echo',
  F: 'Foxtrot',
  G: 'Golf',
  H: 'Hotel',
  I: 'India',
  J: 'Juliett',
  K: 'Kilo',
  L: 'Lima',
  M: 'Mike',
  N: 'November',
  O: 'Oscar',
  P: 'Papa',
  Q: 'Quebec',
  R: 'Romeo',
  S: 'Sierra',
  T: 'Tango',
  U: 'Uniform',
  V: 'Victor',
  W: 'Whiskey',
  X: 'X-ray',
  Y: 'Yankee',
  Z: 'Zulu',
  0: 'Zero',
  1: 'One',
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
}
const BY_WORD = new Map(Object.entries(WORDS).map(([char, word]) => [word.toLowerCase(), char]))
// Common other spellings.
for (const [word, char] of [
  ['alpha', 'A'],
  ['juliet', 'J'],
  ['xray', 'X'],
  ['niner', '9'],
]) {
  BY_WORD.set(word, char)
}

/** One code word per letter or digit; spaces become " / ", other characters stay. */
export function toNato(text) {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [...word.toUpperCase()].map((char) => WORDS[char] ?? char).join(' '))
    .join(' / ')
}

/** Code words back to letters. A slash (or a line break) separates words. */
export function fromNato(text) {
  return text
    .trim()
    .split(/\s*[/\n]\s*/)
    .filter(Boolean)
    .map((word) =>
      word
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((codeWord) => {
          const char = BY_WORD.get(codeWord.toLowerCase())
          if (char) return char
          if (codeWord.length === 1) return codeWord
          throw new ToolError(`“${codeWord}” is not a NATO alphabet word.`)
        })
        .join(''),
    )
    .join(' ')
}
