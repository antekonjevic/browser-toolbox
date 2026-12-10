import { HASH_FORMAT_FIELD, hashTool } from '#lib/crypto/hash.js'

export const outputLabel = 'SHA-256 hash'

export const options = [HASH_FORMAT_FIELD]

// Empty text has a hash too, so it is computed rather than left blank.
export const runOnEmpty = true

export const run = hashTool('SHA-256')

export const examples = [
  { input: 'abc', output: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' },
  { input: '', output: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
  {
    input: 'abc',
    options: { format: 'base64' },
    output: 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=',
  },
]
