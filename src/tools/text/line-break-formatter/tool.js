import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Caption or post'
export const outputLabel = 'With line breaks that stay'

const FILLERS = {
  braille: String.fromCodePoint(0x2800),
  zero: String.fromCodePoint(0x200b),
  dot: '.',
  middot: '·',
}

export const options = [
  {
    id: 'filler',
    type: 'select',
    label: 'Fill empty lines with',
    data: [
      { value: 'braille', label: 'An invisible blank (Braille blank)' },
      { value: 'zero', label: 'A zero-width space' },
      { value: 'dot', label: 'A dot' },
      { value: 'middot', label: 'A small centered dot' },
    ],
    default: 'braille',
  },
  {
    id: 'trim',
    type: 'switch',
    label: 'Remove spaces at the ends of lines (they make apps join lines)',
    default: true,
  },
]

export function run(input, { filler, trim }) {
  const lines = splitLines(input)
  // Empty lines before and after the text are not part of it.
  const first = lines.findIndex((line) => line.trim() !== '')
  if (first === -1) return ''
  const last = lines.findLastIndex((line) => line.trim() !== '')
  return lines
    .slice(first, last + 1)
    .map((line) => {
      if (line.trim() === '') return FILLERS[filler]
      return trim ? line.trimEnd() : line
    })
    .join('\n')
}

export const examples = [
  {
    input: '\nNew drop this Friday 🎉  \n\nThree colors.\nOne price.\n   \n\nLink in bio.\n',
    output:
      'New drop this Friday 🎉\n\u{2800}\nThree colors.\nOne price.\n\u{2800}\n\u{2800}\nLink in bio.',
  },
  {
    input: 'First paragraph. \n\nSecond paragraph.',
    options: { filler: 'dot', trim: false },
    output: 'First paragraph. \n.\nSecond paragraph.',
  },
  { input: 'One\n\nTwo', options: { filler: 'zero' }, output: 'One\n\u{200b}\nTwo' },
  { input: 'A\n\nB', options: { filler: 'middot' }, output: 'A\n·\nB' },
]
