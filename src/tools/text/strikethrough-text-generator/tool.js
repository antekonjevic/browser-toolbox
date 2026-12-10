import { styleChoices, styled } from '#lib/text/fancy.js'

export const inputLabel = 'Text'
export const outputLabel = 'Text with the line'

export const options = [
  {
    id: 'style',
    type: 'select',
    label: 'Line',
    data: styleChoices(['strike', 'slash', 'underline', 'doubleUnderline', 'overline']),
    default: 'strike',
  },
]

export const run = (input, { style }) => styled(input, style)

export const examples = [
  {
    input: 'no longer true',
    output:
      'n\u{336}o\u{336} \u{336}l\u{336}o\u{336}n\u{336}g\u{336}e\u{336}r\u{336} \u{336}t\u{336}r\u{336}u\u{336}e\u{336}',
  },
  {
    input: 'wrong',
    options: { style: 'slash' },
    output: 'w\u{338}r\u{338}o\u{338}n\u{338}g\u{338}',
  },
  {
    input: 'mind this',
    options: { style: 'underline' },
    output: 'm\u{332}i\u{332}n\u{332}d\u{332} \u{332}t\u{332}h\u{332}i\u{332}s\u{332}',
  },
  {
    input: 'total',
    options: { style: 'doubleUnderline' },
    output: 't\u{333}o\u{333}t\u{333}a\u{333}l\u{333}',
  },
  {
    input: 'x + y',
    options: { style: 'overline' },
    output: 'x\u{305} \u{305}+\u{305} \u{305}y\u{305}',
  },
  { input: 'one\ntwo', output: 'o\u{336}n\u{336}e\u{336}\nt\u{336}w\u{336}o\u{336}' },
]
