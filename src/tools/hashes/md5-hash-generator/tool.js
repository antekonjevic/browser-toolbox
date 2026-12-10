import { utf8 } from '#lib/binary/bytes.js'
import { HASH_FORMAT_FIELD, formatDigest } from '#lib/crypto/hash.js'
import { md5 } from '#lib/crypto/md5.js'

export const outputLabel = 'MD5 hash'

export const options = [HASH_FORMAT_FIELD]

// Empty text has a hash too, so it is computed rather than left blank.
export const runOnEmpty = true

export const run = (input, { format }) => formatDigest(md5(utf8(input)), format)

export const examples = [
  {
    input: 'The quick brown fox jumps over the lazy dog',
    output: '9e107d9d372bb6826bd81d3542a419d6',
  },
  { input: '', output: 'd41d8cd98f00b204e9800998ecf8427e' },
  { input: 'abc', options: { format: 'base64' }, output: 'kAFQmDzST7DWlj99KOF/cg==' },
]
