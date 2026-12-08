import { encodeText } from '#lib/binary/base64.js'

export const inputLabel = 'Text'
export const outputLabel = 'Base64'

export const options = [
  { id: 'urlSafe', type: 'switch', label: 'URL-safe (- and _, no padding)', default: false },
]

export const run = (input, { urlSafe }) => encodeText(input, { urlSafe })

export const examples = [
  { input: 'Hello, world!', output: 'SGVsbG8sIHdvcmxkIQ==' },
  { input: 'café ☕', output: 'Y2Fmw6kg4piV' },
  { input: '<<???>>', options: { urlSafe: true }, output: 'PDw_Pz8-Pg' },
]
