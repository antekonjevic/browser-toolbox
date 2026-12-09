import { CONTROL, DIRECTION_MARK, SPECIAL_SPACE, removeZeroWidth } from '#lib/text/invisible.js'

export const inputLabel = 'Text'
export const outputLabel = 'Clean text'

export const options = [
  {
    id: 'spaces',
    type: 'switch',
    label: 'Turn non-breaking and other special spaces into plain spaces',
    default: true,
  },
  {
    id: 'direction',
    type: 'switch',
    label: 'Remove direction marks (they can matter in Arabic and Hebrew text)',
    default: true,
  },
  { id: 'controls', type: 'switch', label: 'Remove control characters', default: true },
  {
    id: 'keepEmoji',
    type: 'switch',
    label: 'Keep the joiners that hold emoji together',
    default: true,
  },
]

export function run(input, { spaces, direction, controls, keepEmoji }) {
  let text = removeZeroWidth(input, keepEmoji)
  if (direction) text = text.replace(DIRECTION_MARK, '')
  if (controls) text = text.replace(CONTROL, '')
  // The Unicode line and paragraph separators become ordinary line breaks.
  if (spaces) text = text.replace(SPECIAL_SPACE, ' ').replace(/[\u{2028}\u{2029}]/gu, '\n')
  return text
}

export const examples = [
  {
    input:
      '\u{feff}Price:\u{a0}100\u{202f}€ for the zero\u{200b}-width\u{200b} test\u{ad} case 👩\u{200d}💻',
    output: 'Price: 100 € for the zero-width test case 👩\u{200d}💻',
  },
  {
    input:
      'user\u{200d}name\u{202e} and a bell\u{7}, flag 🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f} and tags\u{e0041}\u{e0042}',
    output:
      'username and a bell, flag 🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f} and tags',
  },
  {
    input: 'a\u{a0}b\u{200e} \u{7} 👩\u{200d}💻 🏴\u{e0067}\u{e0062}\u{e007f}',
    options: { spaces: false, direction: false, controls: false, keepEmoji: false },
    output: 'a\u{a0}b\u{200e} \u0007 👩💻 🏴',
  },
]
