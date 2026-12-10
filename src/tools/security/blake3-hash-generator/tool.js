import { utf8 } from '#lib/binary/bytes.js'
import { BLAKE3_MOST, blake3 } from '#lib/crypto/blake3.js'
import { HASH_FORMAT_FIELD, formatDigest } from '#lib/crypto/hash.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'BLAKE3 hash'

export const options = [
  {
    id: 'size',
    type: 'number',
    label: 'Output length',
    default: 32,
    min: 1,
    max: BLAKE3_MOST,
    integer: true,
    suffix: ' bytes',
  },
  HASH_FORMAT_FIELD,
]

// Empty text has a hash too.
export const runOnEmpty = true

export function run(input, { size, format }) {
  if (size === undefined) throw new ToolError('Enter the output length, in bytes.')
  return formatDigest(blake3(utf8(input), size), format)
}

export const examples = [
  { input: 'abc', output: '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85' },
  { input: '', output: 'af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262' },
  {
    input: 'The quick brown fox jumps over the lazy dog',
    output: '2f1514181aadccd913abd94cfa592701a5686ab23f8df1dff1b74710febc6d4a',
  },
  {
    input: 'abc',
    options: { format: 'base64' },
    output: 'ZDezrDhGUTP/tjt1JzqNtUjFWEZdedsD/TWcbNW9nYU=',
  },
  {
    input: 'abc',
    options: { size: 64 },
    output:
      '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d851fb250ae7393f5d02813b65d521a0d492d9ba09cf7ce7f4cffd900f23374bf0b',
  },
  { input: 'abc', options: { size: 8 }, output: '6437b3ac38465133' },
  {
    input: 'Gr\u{fc}\u{df}e \u{1f44b}',
    output: '2ceb731989fbfeb20364ba1fac0e827f747af862822aac770662443de7586f72',
  },
]

export const invalid = [{ input: 'abc', options: { size: undefined } }]
