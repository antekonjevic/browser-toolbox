import { sentenceCase } from '#lib/text/case.js'

export const inputLabel = 'Text'
export const outputLabel = 'Sentence case'

export const options = [
  {
    id: 'keepCapitals',
    type: 'switch',
    label: 'Keep words written in capitals, such as NASA',
    default: false,
  },
]

export const run = (input, options) => sentenceCase(input, options)

export const examples = [
  {
    input: "PLEASE READ THIS. I DIDN'T MEAN TO SHOUT! WAS IT TOO LOUD?",
    output: "Please read this. I didn't mean to shout! Was it too loud?",
  },
  {
    input: 'The Report From NASA Is Ready. Send It To The EU Office',
    options: { keepCapitals: true },
    output: 'The report from NASA is ready. Send it to the EU office',
  },
  { input: 'first line\nsecond line', output: 'First line\nSecond line' },
]
