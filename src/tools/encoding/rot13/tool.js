import { rot13 } from '#lib/text/caesar.js'

export const run = (input) => rot13(input)

export const examples = [
  { input: 'Hello, World!', output: 'Uryyb, Jbeyq!' },
  { input: 'Uryyb, Jbeyq!', output: 'Hello, World!' },
]
