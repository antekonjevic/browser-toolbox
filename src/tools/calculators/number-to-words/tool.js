// Numbers spelled out in English, a number on each line.
import { eachLine } from '#lib/text/lines.js'
import { AND_FIELD, LETTERS_FIELD, letterCase, numberWords } from '#lib/text/number-words.js'

export const inputLabel = 'Numbers'
export const outputLabel = 'In words'

export const options = [
  {
    id: 'form',
    type: 'segmented',
    label: 'Form',
    data: [
      { value: 'cardinal', label: 'One, two, three' },
      { value: 'ordinal', label: 'First, second, third' },
    ],
    default: 'cardinal',
  },
  LETTERS_FIELD,
  AND_FIELD,
]

export const run = (input, { form, letters, and }) =>
  eachLine(input, (line) =>
    letterCase(numberWords(line, { and, ordinal: form === 'ordinal' }), letters),
  )

export const examples = [
  { input: '1234', output: 'one thousand two hundred thirty-four' },
  {
    input: '21\n105\n1,000,000\n-12\n3.14',
    output: 'twenty-one\none hundred five\none million\nminus twelve\nthree point one four',
  },
  {
    input: '1\n2\n3\n21\n100\n112',
    options: { form: 'ordinal' },
    output: 'first\nsecond\nthird\ntwenty-first\none hundredth\none hundred twelfth',
  },
  {
    input: '105\n2026',
    options: { and: true, letters: 'sentence' },
    output: 'One hundred and five\nTwo thousand and twenty-six',
  },
  {
    input: '9007199254740993',
    options: { letters: 'title' },
    output:
      'Nine Quadrillion Seven Trillion One Hundred Ninety-Nine Billion Two Hundred Fifty-Four Million Seven Hundred Forty Thousand Nine Hundred Ninety-Three',
  },
  { input: '42', options: { letters: 'upper' }, output: 'FORTY-TWO' },
]

export const invalid = [
  'abc',
  '1e6',
  '12\ntwelve',
  '1,5',
  '1.234,56',
  { input: '2.5', options: { form: 'ordinal' } },
  { input: '-1', options: { form: 'ordinal' } },
  '1'.repeat(67),
]
