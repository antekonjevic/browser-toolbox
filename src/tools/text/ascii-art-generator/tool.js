import { removeAccents } from '#lib/text/accents.js'
import { drawText, FONTS, LAYOUTS, unknownCharacters } from '#lib/text/figlet.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'ASCII art'

export const options = [
  {
    id: 'font',
    type: 'select',
    label: 'Font',
    data: FONTS.map(({ id, name }) => ({ value: id, label: name })),
    default: 'standard',
  },
  { id: 'layout', type: 'select', label: 'Letters', data: LAYOUTS, default: 'font' },
]

// A line of 100 letters is already 600 characters wide.
const MOST = 2000

export function run(input, { font, layout }) {
  if (input.trim() === '') return ''
  if (input.length > MOST) {
    throw new ToolError(
      `Large letters are for a few words. This text has ${input.length.toLocaleString('en-US')} characters, and ${MOST.toLocaleString('en-US')} is the most.`,
    )
  }
  // A letter the fonts do not have is drawn without its accent, if that helps.
  const text = unknownCharacters(input).reduce(
    (all, char) => all.replaceAll(char, removeAccents(char)),
    input,
  )
  // Without the empty rows above the first letters and below the last.
  const art = drawText(text, font, layout).replace(/^\n+|\n+$/g, '')
  if (art.trim() === '') {
    throw new ToolError(
      'The fonts have the letters A to Z, the digits, the usual punctuation and the German letters, and none of this text is among them.',
    )
  }
  return art
}

export const examples = [
  {
    input: 'Hello',
    output:
      ' _   _      _ _\n| | | | ___| | | ___\n| |_| |/ _ \\ | |/ _ \\\n|  _  |  __/ | | (_) |\n|_| |_|\\___|_|_|\\___/',
  },
  {
    input: 'Slant',
    options: { font: 'slant' },
    output:
      '   _____ __            __\n  / ___// /___ _____  / /_\n  \\__ \\/ / __ `/ __ \\/ __/\n ___/ / / /_/ / / / / /_\n/____/_/\\__,_/_/ /_/\\__/',
  },
  {
    input: 'Ship it!',
    options: { font: 'small' },
    output:
      " ___ _    _        _ _   _\n/ __| |_ (_)_ __  (_) |_| |\n\\__ \\ ' \\| | '_ \\ | |  _|_|\n|___/_||_|_| .__/ |_|\\__(_)\n           |_|",
  },
  {
    input: '2026',
    options: { font: 'banner' },
    output:
      ' #####    ###    #####   #####\n#     #  #   #  #     # #     #\n      # #     #       # #\n #####  #     #  #####  ######\n#       #     # #       #     #\n#        #   #  #       #     #\n#######   ###   #######  #####',
  },
  {
    input: 'Big',
    options: { font: 'big', layout: 'full' },
    output:
      '  ____    _\n |  _ \\  (_)\n | |_) |  _    __ _\n |  _ <  | |  / _` |\n | |_) | | | | (_| |\n |____/  |_|  \\__, |\n               __/ |\n              |___/',
  },
  {
    input: 'two\nlines',
    options: { font: 'mini' },
    output: '_|_     _\n |_\\/\\/(_)\n\n\n|o._  _  _\n||| |(/__>',
  },
  {
    input: 'Caf\u{e9} \u{2615}',
    options: { font: 'shadow' },
    output:
      '  ___|        _|\n |      _` | |    _ \\\n |     (   | __|  __/\n\\____|\\__,_|_|  \\___|',
  },
  {
    input: 'OK',
    options: { font: 'bubble' },
    output: '  _   _\n / \\ / \\\n( O | K )\n \\_/ \\_/',
  },
  {
    input: 'code',
    options: { font: 'digital', layout: 'fitted' },
    output: '+-++-++-++-+\n|c||o||d||e|\n+-++-++-++-+',
  },
]

export const invalid = ['\u{43f}\u{440}\u{438}\u{432}\u{435}\u{442}']
