// Text in other alphabets of Unicode that look like styles: the mathematical
// letters (bold, italic, script and so on), circled and squared letters, wide
// letters, small capitals, and marks drawn over each character.
import { graphemes, mapLines } from './lines.js'

const from = (...codes) => String.fromCodePoint(...codes)

/**
 * A mathematical alphabet: where its capitals, small letters and digits
 * start, and the letters that Unicode had already given a place elsewhere.
 */
function alphabet(capitals, small, digits, others = {}) {
  const map = new Map(Object.entries(others).map(([letter, code]) => [letter, from(code)]))
  const run = (first, start, count) => {
    for (let i = 0; i < count; i++) {
      const letter = from(first.charCodeAt(0) + i)
      if (start !== null && !map.has(letter)) map.set(letter, from(start + i))
    }
  }
  run('A', capitals, 26)
  run('a', small, 26)
  run('0', digits, 10)
  return map
}

/** A map from letters written in a row to the code points that replace them. */
const pairs = (letters, codes) => new Map(codes.map((code, i) => [letters[i], from(code)]))

const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const UPPER = LOWER.toUpperCase()
const DIGITS = '0123456789'

const SMALL_CAPS = pairs(
  LOWER,
  [
    0x1d00, 0x299, 0x1d04, 0x1d05, 0x1d07, 0xa730, 0x262, 0x29c, 0x26a, 0x1d0a, 0x1d0b, 0x29f,
    0x1d0d, 0x274, 0x1d0f, 0x1d18, 0x1eb, 0x280, 0xa731, 0x1d1b, 0x1d1c, 0x1d20, 0x1d21, 0x78,
    0x28f, 0x1d22,
  ],
)

const SUPERSCRIPT = new Map([
  ...pairs(
    LOWER,
    [
      0x1d43, 0x1d47, 0x1d9c, 0x1d48, 0x1d49, 0x1da0, 0x1d4d, 0x2b0, 0x2071, 0x2b2, 0x1d4f, 0x2e1,
      0x1d50, 0x207f, 0x1d52, 0x1d56, 0x71, 0x2b3, 0x2e2, 0x1d57, 0x1d58, 0x1d5b, 0x2b7, 0x2e3,
      0x2b8, 0x1dbb,
    ],
  ),
  ...pairs(
    'ABDEGHIJKLMNOPRTUVW',
    [
      0x1d2c, 0x1d2e, 0x1d30, 0x1d31, 0x1d33, 0x1d34, 0x1d35, 0x1d36, 0x1d37, 0x1d38, 0x1d39,
      0x1d3a, 0x1d3c, 0x1d3e, 0x1d3f, 0x1d40, 0x1d41, 0x2c7d, 0x1d42,
    ],
  ),
  ...pairs(DIGITS, [0x2070, 0xb9, 0xb2, 0xb3, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078, 0x2079]),
  ...pairs('+-=()', [0x207a, 0x207b, 0x207c, 0x207d, 0x207e]),
])

const UPSIDE_DOWN = new Map([
  ...pairs(
    LOWER,
    [
      0x250, 0x71, 0x254, 0x70, 0x1dd, 0x25f, 0x183, 0x265, 0x1d09, 0x27e, 0x29e, 0x6c, 0x26f, 0x75,
      0x6f, 0x64, 0x62, 0x279, 0x73, 0x287, 0x6e, 0x28c, 0x28d, 0x78, 0x28e, 0x7a,
    ],
  ),
  ...pairs(
    UPPER,
    [
      0x2200, 0x15fa, 0x186, 0x15e1, 0x18e, 0x2132, 0x2141, 0x48, 0x49, 0x17f, 0x29e, 0x2e5, 0x57,
      0x4e, 0x4f, 0x500, 0x38c, 0x1d1a, 0x53, 0x22a5, 0x2229, 0x39b, 0x4d, 0x58, 0x2144, 0x5a,
    ],
  ),
  ...pairs(DIGITS, [0x30, 0x196, 0x1105, 0x190, 0x3123, 0x3db, 0x39, 0x3125, 0x38, 0x36]),
  ...pairs(
    '.,\'"?!()[]{}<>&_',
    [
      0x2d9, 0x27, 0x2c, 0x201e, 0xbf, 0xa1, 0x29, 0x28, 0x5d, 0x5b, 0x7d, 0x7b, 0x3e, 0x3c, 0x214b,
      0x203e,
    ],
  ),
])

/** Circled digits start at 1; the nought stands elsewhere. */
const circledDigits = (one, nought) =>
  Object.fromEntries([...DIGITS].map((d, i) => [d, i === 0 ? nought : one + i - 1]))

/** Letters in a square or circle exist as capitals only, so small letters borrow them. */
function capitalsOnly(start, others = {}) {
  const map = alphabet(start, start, null, others)
  // Four of the dark squares double as emoji; this asks for the plain letter.
  if (start === 0x1f170) {
    for (const letter of 'ABOPabop') map.set(letter, map.get(letter) + from(0xfe0e))
  }
  return map
}

const WIDE = new Map(
  Array.from({ length: 94 }, (_, i) => [from(0x21 + i), from(0xff01 + i)]).concat([
    [' ', from(0x3000)],
  ]),
)

/** Replaces every character a map knows; an accented letter keeps its accent. */
function replaceWith(map) {
  return (text) =>
    text.replace(/./gsu, (char) => {
      if (map.has(char)) return map.get(char)
      const [base, ...marks] = char.normalize('NFD')
      return marks.length && map.has(base) ? map.get(base) + marks.join('') : char
    })
}

/** Draws a combining mark over every character but the line breaks. */
function markWith(code) {
  const mark = from(code)
  return (text) =>
    mapLines(text, (line) =>
      graphemes(line)
        .map((part) => part + mark)
        .join(''),
    )
}

const upsideDown = (text) =>
  mapLines(text, (line) => graphemes(replaceWith(UPSIDE_DOWN)(line)).reverse().join(''))

const style = (id, name, apply) => ({ id, name, apply })
const letters = (id, name, ...parts) => style(id, name, replaceWith(alphabet(...parts)))

/** Every style, in the order they are listed: { id, name, apply(text) }. */
export const STYLES = [
  letters('bold', 'Bold', 0x1d400, 0x1d41a, 0x1d7ce),
  letters('italic', 'Italic', 0x1d434, 0x1d44e, null, { h: 0x210e }),
  letters('boldItalic', 'Bold italic', 0x1d468, 0x1d482, 0x1d7ce),
  letters('sans', 'Sans-serif', 0x1d5a0, 0x1d5ba, 0x1d7e2),
  letters('sansBold', 'Sans-serif bold', 0x1d5d4, 0x1d5ee, 0x1d7ec),
  letters('sansItalic', 'Sans-serif italic', 0x1d608, 0x1d622, null),
  letters('sansBoldItalic', 'Sans-serif bold italic', 0x1d63c, 0x1d656, 0x1d7ec),
  letters('script', 'Script', 0x1d49c, 0x1d4b6, null, {
    B: 0x212c,
    E: 0x2130,
    F: 0x2131,
    H: 0x210b,
    I: 0x2110,
    L: 0x2112,
    M: 0x2133,
    R: 0x211b,
    e: 0x212f,
    g: 0x210a,
    o: 0x2134,
  }),
  letters('scriptBold', 'Script bold', 0x1d4d0, 0x1d4ea, 0x1d7ce),
  letters('fraktur', 'Gothic (Fraktur)', 0x1d504, 0x1d51e, null, {
    C: 0x212d,
    H: 0x210c,
    I: 0x2111,
    R: 0x211c,
    Z: 0x2128,
  }),
  letters('frakturBold', 'Gothic bold', 0x1d56c, 0x1d586, 0x1d7ce),
  letters('doubleStruck', 'Double-struck (outlined)', 0x1d538, 0x1d552, 0x1d7d8, {
    C: 0x2102,
    H: 0x210d,
    N: 0x2115,
    P: 0x2119,
    Q: 0x211a,
    R: 0x211d,
    Z: 0x2124,
  }),
  letters('monospace', 'Typewriter (monospace)', 0x1d670, 0x1d68a, 0x1d7f6),
  style('wide', 'Wide (fullwidth)', replaceWith(WIDE)),
  letters('circled', 'Circled', 0x24b6, 0x24d0, null, circledDigits(0x2460, 0x24ea)),
  style(
    'circledDark',
    'Circled, dark',
    replaceWith(capitalsOnly(0x1f150, circledDigits(0x2776, 0x24ff))),
  ),
  style('squared', 'Squared', replaceWith(capitalsOnly(0x1f130))),
  style('squaredDark', 'Squared, dark', replaceWith(capitalsOnly(0x1f170))),
  style('smallCaps', 'Small capitals', replaceWith(SMALL_CAPS)),
  style('superscript', 'Superscript', replaceWith(SUPERSCRIPT)),
  style('upsideDown', 'Upside down', upsideDown),
  style('strike', 'Strikethrough', markWith(0x336)),
  style('slash', 'Slashed', markWith(0x338)),
  style('underline', 'Underlined', markWith(0x332)),
  style('doubleUnderline', 'Double underlined', markWith(0x333)),
  style('overline', 'Overlined', markWith(0x305)),
]

const BY_ID = new Map(STYLES.map((entry) => [entry.id, entry]))

/** The text in one style, named by its id. */
export const styled = (text, id) => BY_ID.get(id).apply(text)

/** The choices of a select field for some of the styles. */
export const styleChoices = (ids) => ids.map((id) => ({ value: id, label: BY_ID.get(id).name }))
