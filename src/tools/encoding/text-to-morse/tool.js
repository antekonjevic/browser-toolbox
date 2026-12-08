import { toMorse } from '#lib/text/morse.js'

export const inputLabel = 'Text'
export const outputLabel = 'Morse code'

export const run = (input) => toMorse(input)

export const examples = [
  { input: 'SOS', output: '... --- ...' },
  { input: 'HELLO WORLD', output: '.... . .-.. .-.. --- / .-- --- .-. .-.. -..' },
]

export const invalid = ['#hashtag']
