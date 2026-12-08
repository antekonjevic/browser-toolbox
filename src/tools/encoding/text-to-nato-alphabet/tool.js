import { toNato } from '#lib/text/nato.js'

export const inputLabel = 'Text'
export const outputLabel = 'NATO alphabet'

export const run = (input) => toNato(input)

export const examples = [
  { input: 'AB12', output: 'Alfa Bravo One Two' },
  { input: 'KX7 Q', output: 'Kilo X-ray Seven / Quebec' },
]
