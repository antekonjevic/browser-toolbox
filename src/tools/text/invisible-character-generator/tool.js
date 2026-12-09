export const outputLabel = 'Invisible characters'

// The same options always give the same characters.
export const again = false

// [id, code point, what it is good for]
const CHARACTERS = [
  ['hangul', 0x3164, 'Hangul filler (U+3164): counts as a letter, for empty names'],
  ['braille', 0x2800, 'Braille blank (U+2800): a blank that apps do not trim'],
  ['zwsp', 0x200b, 'Zero-width space (U+200B): takes no room at all'],
  ['zwnj', 0x200c, 'Zero-width non-joiner (U+200C)'],
  ['zwj', 0x200d, 'Zero-width joiner (U+200D)'],
  ['wj', 0x2060, 'Word joiner (U+2060): no room, no line break'],
  ['nbsp', 0xa0, 'No-break space (U+00A0): a space that keeps words together'],
  ['em', 0x2003, 'Em space (U+2003): a wide space'],
  ['ideographic', 0x3000, 'Ideographic space (U+3000): a full-width space'],
]

export const options = [
  {
    id: 'character',
    type: 'select',
    label: 'Character',
    data: CHARACTERS.map(([value, , label]) => ({ value, label })),
    default: 'hangul',
  },
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 1000, step: 1 },
]

export function generate({ character, count }) {
  const [, code] = CHARACTERS.find(([id]) => id === character)
  return String.fromCodePoint(code).repeat(count)
}

export const examples = [
  { options: {}, seed: 1, output: '\u{3164}', pattern: /^\u{3164}$/u },
  {
    options: { character: 'zwsp', count: 3 },
    seed: 1,
    output: '\u{200b}\u{200b}\u{200b}',
    pattern: /^\u{200b}{3}$/u,
  },
  {
    options: { character: 'nbsp', count: 2 },
    seed: 1,
    output: '\u{a0}\u{a0}',
    pattern: /^\u{a0}{2}$/u,
  },
]
