import { decodeText } from '#lib/binary/base64.js'

export const inputLabel = 'Base64'
export const outputLabel = 'Text'

export const run = (input) => decodeText(input)

export const examples = [
  { input: 'SGVsbG8sIHdvcmxkIQ==', output: 'Hello, world!' },
  { input: 'PDw_Pz8-Pg', output: '<<???>>' },
]

export const invalid = ['not base64!', 'Zm9vY', '/w==']
