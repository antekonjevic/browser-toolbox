import { autoDecode } from '#lib/binary/auto-decode.js'

export const inputLabel = 'Encoded text'
export const outputLabel = 'Decoded'

/** The first line names what was found, so the result says how it was read. */
export async function run(input) {
  const { steps, text } = await autoDecode(input)
  return `Decoded: ${steps.join(', then ')}\n\n${text}`
}

export const examples = [
  { input: 'SGVsbG8sIHdvcmxkIQ==', output: 'Decoded: Base64\n\nHello, world!' },
  {
    input: 'YSUzRDElMjZiJTNEJUMzJUE5',
    output: 'Decoded: Base64, then URL encoding\n\na=1&b=é',
  },
  { input: '48 65 6c 6c 6f', output: 'Decoded: Hex\n\nHello' },
]

export const invalid = ['plain words', 'test']
