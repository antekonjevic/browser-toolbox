// Amounts of money in words, as written on a check.
import { eachLine } from '#lib/text/lines.js'
import { AND_FIELD, LETTERS_FIELD, amountWords, letterCase } from '#lib/text/number-words.js'

export const inputLabel = 'Amounts'
export const outputLabel = 'In words'

export const options = [
  {
    id: 'currency',
    type: 'select',
    label: 'Currency',
    data: [
      { value: 'dollar', label: 'Dollars and cents' },
      { value: 'euro', label: 'Euros and cents' },
      { value: 'pound', label: 'Pounds and pence' },
      { value: 'rupee', label: 'Rupees and paise' },
      { value: 'peso', label: 'Pesos and centavos' },
      { value: 'franc', label: 'Francs and centimes' },
      { value: 'none', label: 'No currency' },
    ],
    default: 'dollar',
  },
  {
    id: 'cents',
    type: 'segmented',
    label: 'Cents',
    data: [
      { value: 'fraction', label: 'As 56/100' },
      { value: 'words', label: 'In words' },
    ],
    default: 'fraction',
  },
  { ...LETTERS_FIELD, default: 'sentence' },
  { id: 'only', type: 'switch', label: 'End with \u{201c}only\u{201d}', default: false },
  AND_FIELD,
]

export const run = (input, { currency, cents, letters, only, and }) =>
  eachLine(input, (line) => letterCase(amountWords(line, { currency, cents, and, only }), letters))

export const examples = [
  { input: '1234.56', output: 'One thousand two hundred thirty-four and 56/100 dollars' },
  {
    input: '$2,500.00\n75.5\n0.99',
    output:
      'Two thousand five hundred and 00/100 dollars\nSeventy-five and 50/100 dollars\nZero and 99/100 dollars',
  },
  {
    input: '1234.56\n1.01\n20',
    options: { cents: 'words' },
    output:
      'One thousand two hundred thirty-four dollars and fifty-six cents\nOne dollar and one cent\nTwenty dollars',
  },
  {
    input: '350.20',
    options: { currency: 'pound', cents: 'words', only: true, and: true, letters: 'title' },
    output: 'Three Hundred and Fifty Pounds and Twenty Pence Only',
  },
  {
    input: '15000',
    options: { currency: 'rupee', cents: 'words', only: true, letters: 'upper' },
    output: 'FIFTEEN THOUSAND RUPEES ONLY',
  },
  { input: '99.95', options: { currency: 'none' }, output: 'Ninety-nine and 95/100' },
]

export const invalid = ['abc', '-20', '12.345', '10\nten', '12,50', '1 234,50']
