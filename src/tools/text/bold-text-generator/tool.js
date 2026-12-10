import { styleChoices, styled } from '#lib/text/fancy.js'

export const inputLabel = 'Text'
export const outputLabel = 'Bold text'

export const options = [
  {
    id: 'style',
    type: 'select',
    label: 'Kind of bold',
    data: styleChoices([
      'sansBold',
      'bold',
      'sansBoldItalic',
      'boldItalic',
      'scriptBold',
      'frakturBold',
    ]),
    default: 'sansBold',
  },
]

export const run = (input, { style }) => styled(input, style)

export const examples = [
  {
    input: 'Hello World 2026',
    output:
      '\u{1d5db}\u{1d5f2}\u{1d5f9}\u{1d5f9}\u{1d5fc} \u{1d5ea}\u{1d5fc}\u{1d5ff}\u{1d5f9}\u{1d5f1} \u{1d7ee}\u{1d7ec}\u{1d7ee}\u{1d7f2}',
  },
  {
    input: 'Hello World 2026',
    options: { style: 'bold' },
    output:
      '\u{1d407}\u{1d41e}\u{1d425}\u{1d425}\u{1d428} \u{1d416}\u{1d428}\u{1d42b}\u{1d425}\u{1d41d} \u{1d7d0}\u{1d7ce}\u{1d7d0}\u{1d7d4}',
  },
  {
    input: 'Sale ends Friday!',
    options: { style: 'sansBoldItalic' },
    output:
      '\u{1d64e}\u{1d656}\u{1d661}\u{1d65a} \u{1d65a}\u{1d663}\u{1d659}\u{1d668} \u{1d641}\u{1d667}\u{1d65e}\u{1d659}\u{1d656}\u{1d66e}!',
  },
  {
    input: 'Read me',
    options: { style: 'boldItalic' },
    output: '\u{1d479}\u{1d486}\u{1d482}\u{1d485} \u{1d48e}\u{1d486}',
  },
  {
    input: 'Once upon a time',
    options: { style: 'scriptBold' },
    output:
      '\u{1d4de}\u{1d4f7}\u{1d4ec}\u{1d4ee} \u{1d4fe}\u{1d4f9}\u{1d4f8}\u{1d4f7} \u{1d4ea} \u{1d4fd}\u{1d4f2}\u{1d4f6}\u{1d4ee}',
  },
  {
    input: 'Old News',
    options: { style: 'frakturBold' },
    output: '\u{1d57a}\u{1d591}\u{1d589} \u{1d579}\u{1d58a}\u{1d59c}\u{1d598}',
  },
  {
    input: 'Caf\u{e9}\n\u{43f}\u{440}\u{438}\u{432}\u{435}\u{442} 1+1',
    output:
      '\u{1d5d6}\u{1d5ee}\u{1d5f3}\u{1d5f2}\u{301}\n\u{43f}\u{440}\u{438}\u{432}\u{435}\u{442} \u{1d7ed}+\u{1d7ed}',
  },
]
