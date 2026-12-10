import { bytesToBase64 } from '#lib/binary/base64.js'
import { formatBytes, utf8 } from '#lib/binary/bytes.js'
import { compress } from '#lib/binary/compression.js'

export const inputLabel = 'Text'
export const outputLabel = 'Gzip data'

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

// The tenth byte of a gzip header names the operating system, and each system
// and browser writes its own. "Unknown" gives the same result everywhere.
const SYSTEM_AT = 9
const UNKNOWN_SYSTEM = 255

export async function run(input, { encoding }) {
  const bytes = await compress(utf8(input), 'gzip')
  bytes[SYSTEM_AT] = UNKNOWN_SYSTEM
  return encoding === 'hex' ? formatBytes(bytes, 16) : bytesToBase64(bytes)
}

export const examples = [
  {
    input: 'Hello, world! Hello, world!',
    output: 'H4sIAAAAAAAA//NIzcnJ11Eozy/KSVFU8EDmAQCMQ58RGwAAAA==',
  },
  {
    input: 'Hello, world! Hello, world!',
    options: { encoding: 'hex' },
    output:
      '1f 8b 08 00 00 00 00 00 00 ff f3 48 cd c9 c9 d7 51 28 cf 2f ca 49 51 54 f0 40 e6 01 00 8c 43 9f 11 1b 00 00 00',
  },
]
