import { fromNato } from '#lib/text/nato.js'

export const inputLabel = 'NATO alphabet'
export const outputLabel = 'Text'

export const run = (input) => fromNato(input)

export const examples = [
  { input: 'Alfa Bravo One Two', output: 'AB12' },
  { input: 'kilo xray seven / quebec', output: 'KX7 Q' },
]

export const invalid = ['Alfa Banana']
