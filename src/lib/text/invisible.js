// Characters that cannot be seen, or that look like a plain space and are not.

/** Spaces with a width of their own: [code point, name]. */
export const SPECIAL_SPACES = [
  [0x00a0, 'No-break space'],
  [0x1680, 'Ogham space mark'],
  [0x2000, 'En quad'],
  [0x2001, 'Em quad'],
  [0x2002, 'En space'],
  [0x2003, 'Em space'],
  [0x2004, 'Three-per-em space'],
  [0x2005, 'Four-per-em space'],
  [0x2006, 'Six-per-em space'],
  [0x2007, 'Figure space'],
  [0x2008, 'Punctuation space'],
  [0x2009, 'Thin space'],
  [0x200a, 'Hair space'],
  [0x202f, 'Narrow no-break space'],
  [0x205f, 'Medium mathematical space'],
  [0x2800, 'Braille blank'],
  [0x3000, 'Ideographic space'],
  [0x3164, 'Hangul filler'],
  [0xffa0, 'Halfwidth Hangul filler'],
]

/** Characters that take no space at all: [code point, name]. */
export const ZERO_WIDTH = [
  [0x00ad, 'Soft hyphen'],
  [0x034f, 'Combining grapheme joiner'],
  [0x180e, 'Mongolian vowel separator'],
  [0x200b, 'Zero-width space'],
  [0x200c, 'Zero-width non-joiner'],
  [0x200d, 'Zero-width joiner'],
  [0x2060, 'Word joiner'],
  [0x2061, 'Function application'],
  [0x2062, 'Invisible times'],
  [0x2063, 'Invisible separator'],
  [0x2064, 'Invisible plus'],
  [0xfeff, 'Byte order mark'],
]

/** Marks that set the direction of text: [code point, name]. */
export const DIRECTION_MARKS = [
  [0x061c, 'Arabic letter mark'],
  [0x200e, 'Left-to-right mark'],
  [0x200f, 'Right-to-left mark'],
  [0x202a, 'Left-to-right embedding'],
  [0x202b, 'Right-to-left embedding'],
  [0x202c, 'Pop directional formatting'],
  [0x202d, 'Left-to-right override'],
  [0x202e, 'Right-to-left override'],
  [0x2066, 'Left-to-right isolate'],
  [0x2067, 'Right-to-left isolate'],
  [0x2068, 'First strong isolate'],
  [0x2069, 'Pop directional isolate'],
]

const NAMES = new Map([...SPECIAL_SPACES, ...ZERO_WIDTH, ...DIRECTION_MARKS])

// Control characters other than tab and the line breaks.
const CONTROLS = '\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f-\\u009f'
// Tag characters: invisible copies of ASCII, only meaningful after a black flag (🏴).
const TAGS = '\\u{e0001}\\u{e0020}-\\u{e007f}'

const escapes = (list) => list.map(([code]) => `\\u{${code.toString(16)}}`).join('')

export const SPECIAL_SPACE = new RegExp(`[${escapes(SPECIAL_SPACES)}]`, 'gu')
export const DIRECTION_MARK = new RegExp(`[${escapes(DIRECTION_MARKS)}]`, 'gu')
export const CONTROL = new RegExp(`[${CONTROLS}]`, 'gu')
const IS_CONTROL = new RegExp(`^[${CONTROLS}]$`, 'u')

/** U+00A0 style name of a code point. */
export const codePointName = (code) => `U+${code.toString(16).toUpperCase().padStart(4, '0')}`

/** What an unseen character is called, or nothing for a character that can be seen. */
export function invisibleName(char) {
  const code = char.codePointAt(0)
  if (NAMES.has(code)) return NAMES.get(code)
  if (code === 0xe0001 || (code >= 0xe0020 && code <= 0xe007f)) return 'Tag character'
  return IS_CONTROL.test(char) ? 'Control character' : undefined
}

const EMOJI_BEFORE = /(?:\p{Extended_Pictographic}|\u{fe0f}|[\u{1f3fb}-\u{1f3ff}\u{e007f}])$/u
const EMOJI_AFTER = /^\p{Extended_Pictographic}/u
const ZERO_WIDTH_ONE = new RegExp(`[${escapes(ZERO_WIDTH)}]`, 'gu')
const TAG_RUN = new RegExp(`\\u{1f3f4}?[${TAGS}]+`, 'gu')

/**
 * The text without zero-width and tag characters. With `keepEmoji`, the
 * joiners that hold an emoji together (👩‍💻) and the tags of a flag stay.
 */
export function removeZeroWidth(text, keepEmoji = true) {
  return text
    .replace(ZERO_WIDTH_ONE, (char, at) => {
      if (!keepEmoji || char !== '\u{200d}') return ''
      const joins =
        EMOJI_BEFORE.test(text.slice(Math.max(0, at - 2), at)) &&
        EMOJI_AFTER.test(text.slice(at + 1, at + 3))
      return joins ? char : ''
    })
    .replace(TAG_RUN, (run) => {
      const flag = run.startsWith('\u{1f3f4}')
      if (flag && keepEmoji) return run
      return flag ? '\u{1f3f4}' : ''
    })
}

const SPACE_CODES = new Set(SPECIAL_SPACES.map(([code]) => code))

/** Whether a character is one of the spaces that are not the plain one. */
export const isSpecialSpace = (char) => SPACE_CODES.has(char.codePointAt(0))
