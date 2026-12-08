import { bytesToBase64 } from '#lib/binary/base64.js'
import { digestText, toHex } from '#lib/crypto/hash.js'

export const outputLabel = 'SHA-256 hash'

export const options = [
  {
    id: 'format',
    type: 'segmented',
    label: 'Output format',
    data: [
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
    ],
    default: 'hex',
  },
]

// Empty text has a hash too, so it is computed rather than left blank.
export const runOnEmpty = true

export async function run(input, { format }) {
  const digest = await digestText('SHA-256', input)
  return format === 'base64' ? bytesToBase64(digest) : toHex(digest)
}

export const examples = [
  { input: 'abc', output: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' },
  { input: '', output: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
  {
    input: 'abc',
    options: { format: 'base64' },
    output: 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=',
  },
]
