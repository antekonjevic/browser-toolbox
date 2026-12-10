// The emoji of Unicode: finding one by name, giving it a skin tone, and
// writing it the ways code does.
import { EMOJI_LIST } from './emoji-data.js'

const TONE_NAMES = ['light', 'medium-light', 'medium', 'medium-dark', 'dark']
// The five modifiers follow each other from U+1F3FB.
const FIRST_TONE = 0x1f3fb
const VARIATION = 0xfe0f
const isTone = (code) => code >= FIRST_TONE && code < FIRST_TONE + TONE_NAMES.length

/** The choices of a skin tone field: '0' is none, '1' to '5' go from light to dark. */
export const SKIN_TONES = [
  { value: '0', label: 'None (yellow)' },
  ...TONE_NAMES.map((name, i) => ({
    value: String(i + 1),
    label: name[0].toUpperCase() + name.slice(1),
  })),
]

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** What is compared when an emoji is looked up by itself: without tones and variation marks. */
const bare = (codes) => codes.filter((code) => code !== VARIATION && !isTone(code)).join(' ')

let list
/**
 * Every emoji in the order of Unicode: { codes, name, group, tones }. `codes`
 * are its code points, `group` the name of its group, and `tones` how many
 * skin tone modifiers it takes: 0, 1, or 2 for two people.
 */
export function allEmoji() {
  if (!list) {
    list = []
    let group
    for (const line of EMOJI_LIST.split('\n')) {
      if (line.startsWith('@')) {
        group = line.slice(1)
      } else {
        const [, hex, sign, name] = /^([0-9A-F ]+)([=+*])(.*)$/.exec(line)
        const codes = hex.split(' ').map((code) => parseInt(code, 16))
        list.push({
          codes,
          name,
          group,
          tones: '=+*'.indexOf(sign),
          words: plain(name).split(/[^a-z0-9]+/),
          bare: bare(codes),
        })
      }
    }
  }
  return list
}

/** The names of the groups, in order. */
export const emojiGroups = () => [...new Set(allEmoji().map((emoji) => emoji.group))]

/** The code points of an emoji with a skin tone (1 to 5); 0, or an emoji that takes none, stays as it is. */
export function tonedCodes({ codes, tones }, tone) {
  if (tone === 0 || tones === 0) return codes
  const modifier = FIRST_TONE + tone - 1
  // The modifier takes the place of a variation mark after the first code point.
  const rest = codes[1] === VARIATION ? codes.slice(2) : codes.slice(1)
  return tones === 1 ? [codes[0], modifier, ...rest] : [codes[0], modifier, ...rest, modifier]
}

/** An emoji as text, with a skin tone if it takes one. */
export const emojiText = (emoji, tone = 0) => String.fromCodePoint(...tonedCodes(emoji, tone))

/**
 * The emoji that a search finds, in the order of Unicode. Every word of the
 * query has to start a word of the name ("cat" finds "grinning cat", not
 * "location"); a code point (1F600, U+1F600) or an emoji itself finds that
 * emoji. `group` keeps to one group; an empty query finds everything in it.
 */
export function findEmoji(query, group = '') {
  const inGroup = allEmoji().filter((emoji) => group === '' || emoji.group === group)
  const asked = query.trim()
  if (asked === '') return inGroup
  // An emoji that was pasted, in any skin tone.
  const pasted = bare(Array.from(asked, (char) => char.codePointAt(0)))
  const same = inGroup.filter((emoji) => emoji.bare === pasted)
  if (same.length > 0) return same
  const words = plain(asked)
    .split(/[^a-z0-9+]+/)
    .filter(Boolean)
  if (words.length === 0) return []
  return inGroup.filter((emoji) =>
    words.every((word) => {
      const code = /^(?:u\+)?([0-9a-f]{4,6})$/.exec(word)
      return (
        (code !== null && emoji.codes.includes(parseInt(code[1], 16))) ||
        emoji.words.some((part) => part.startsWith(word))
      )
    }),
  )
}

const hex = (code) => code.toString(16).toUpperCase().padStart(4, '0')

/**
 * What there is to know about an emoji in a skin tone: its text, its name,
 * and how to write it in code. `units` is its length in JavaScript (UTF-16)
 * and `bytes` its size in UTF-8.
 */
export function emojiFacts(emoji, tone = 0) {
  const codes = tonedCodes(emoji, tone)
  const text = String.fromCodePoint(...codes)
  const toned = codes !== emoji.codes
  return {
    text,
    name: toned ? `${emoji.name}: ${TONE_NAMES[tone - 1]} skin tone` : emoji.name,
    group: emoji.group,
    codePoints: codes.map((code) => `U+${hex(code)}`).join(' '),
    html: codes.map((code) => `&#x${hex(code)};`).join(''),
    js: codes.map((code) => `\\u{${hex(code)}}`).join(''),
    css: codes.map((code) => `\\${hex(code)}`).join(''),
    units: text.length,
    bytes: new TextEncoder().encode(text).length,
  }
}
