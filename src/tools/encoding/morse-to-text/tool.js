import { fromMorse } from '#lib/text/morse.js'

export const inputLabel = 'Morse code'
export const outputLabel = 'Text'

export const run = (input) => fromMorse(input)

export const examples = [
  { input: '... --- ...', output: 'SOS' },
  { input: '.... . .-.. .-.. --- / .-- --- .-. .-.. -..', output: 'HELLO WORLD' },
  { input: '·− / −···', output: 'A B' },
]

export const invalid = ['.-.-.-.-.-']
