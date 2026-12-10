import { HASH_FORMAT_FIELD, hashTool } from '#lib/crypto/hash.js'

export const outputLabel = 'SHA-1 hash'

export const options = [HASH_FORMAT_FIELD]

// Empty text has a hash too, so it is computed rather than left blank.
export const runOnEmpty = true

export const run = hashTool('SHA-1')

// The examples of FIPS 180-1.
export const examples = [
  { input: 'abc', output: 'a9993e364706816aba3e25717850c26c9cd0d89d' },
  {
    input: 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
    output: '84983e441c3bd26ebaae4aa1f95129e5e54670f1',
  },
  { input: '', output: 'da39a3ee5e6b4b0d3255bfef95601890afd80709' },
  { input: 'abc', options: { format: 'base64' }, output: 'qZk+NkcGgWq6PiVxeFDCbJzQ2J0=' },
]
