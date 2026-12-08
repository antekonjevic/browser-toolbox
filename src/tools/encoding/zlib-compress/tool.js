import { bytesToBase64 } from '#lib/binary/base64.js'
import { formatBytes, utf8 } from '#lib/binary/bytes.js'
import { compress } from '#lib/binary/compression.js'

export const inputLabel = 'Text'
export const outputLabel = 'Zlib data'

export const options = [
  {
    id: 'encoding',
    type: 'segmented',
    label: 'Output as',
    data: [
      { value: 'base64', label: 'Base64' },
      { value: 'hex', label: 'Hex' },
    ],
    default: 'base64',
  },
]

export async function run(input, { encoding }) {
  const bytes = await compress(utf8(input), 'deflate')
  return encoding === 'hex' ? formatBytes(bytes, 16) : bytesToBase64(bytes)
}

export const examples = [
  { input: 'Hello, world! Hello, world!', output: 'eJzzSM3JyddRKM8vyklRVPBA5gEAgfsJMw==' },
  {
    input: 'Hello, world! Hello, world!',
    options: { encoding: 'hex' },
    output: '78 9c f3 48 cd c9 c9 d7 51 28 cf 2f ca 49 51 54 f0 40 e6 01 00 81 fb 09 33',
  },
]
