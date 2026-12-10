import { utf8 } from '#lib/binary/bytes.js'
import { HASH_FORMAT_FIELD, formatDigest } from '#lib/crypto/hash.js'
import { SHA3_VARIANTS, sha3 } from '#lib/crypto/sha3.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'Hash'

// A megabyte of SHAKE is more than anything asks for.
const MOST = 1024

export const options = [
  {
    id: 'variant',
    type: 'select',
    label: 'Function',
    data: Object.entries(SHA3_VARIANTS).map(([value, { name }]) => ({
      value,
      label: value === 'keccak-256' ? `${name} (Ethereum)` : name,
    })),
    default: 'sha3-256',
  },
  {
    id: 'size',
    type: 'number',
    label: 'SHAKE output length',
    description: 'Only for SHAKE128 and SHAKE256',
    default: 32,
    min: 1,
    max: MOST,
    integer: true,
    suffix: ' bytes',
  },
  HASH_FORMAT_FIELD,
]

// Empty text has a hash too.
export const runOnEmpty = true

export function run(input, { variant, size, format }) {
  if (SHA3_VARIANTS[variant].anyLength && size === undefined) {
    throw new ToolError('Enter the output length for SHAKE, in bytes.')
  }
  return formatDigest(sha3(variant, utf8(input), size), format)
}

// The values for "abc" and for empty text are those of the standard (FIPS 202) and its examples.
export const examples = [
  { input: 'abc', output: '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532' },
  { input: '', output: 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a' },
  {
    input: 'abc',
    options: { variant: 'sha3-224' },
    output: 'e642824c3f8cf24ad09234ee7d3c766fc9a3a5168d0c94ad73b46fdf',
  },
  {
    input: 'abc',
    options: { variant: 'sha3-384' },
    output:
      'ec01498288516fc926459f58e2c6ad8df9b473cb0fc08c2596da7cf0e49be4b298d88cea927ac7f539f1edf228376d25',
  },
  {
    input: 'abc',
    options: { variant: 'sha3-512', format: 'base64' },
    output:
      't1GFCxpXFopWk82SS2sJbgj2IYJ0RPcNiE9dAkDScS4Q4RbpGSrzyRp+xXZH45NAVzQLTPQI1aVlkvgnTuxT8A==',
  },
  {
    input: 'The quick brown fox jumps over the lazy dog',
    options: { variant: 'shake128' },
    output: 'f4202e3c5852f9182a0430fd8144f0a74b95e7417ecae17db0f8cfeed0e3e66e',
  },
  {
    input: 'The quick brown fox jumps over the lazy dog',
    options: { variant: 'shake256', size: 64 },
    output:
      '2f671343d9b2e1604dc9dcf0753e5fe15c7c64a0d283cbbf722d411a0e36f6ca1d01d1369a23539cd80f7c054b6e5daf9c962cad5b8ed5bd11998b40d5734442',
  },
  {
    input: '',
    options: { variant: 'keccak-256' },
    output: 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470',
  },
  {
    input: 'transfer(address,uint256)',
    options: { variant: 'keccak-256' },
    output: 'a9059cbb2ab09eb219583f4a59a5d0623ade346d962bcd4e46b11da047c9049b',
  },
  {
    input: 'Gr\u{fc}\u{df}e \u{1f44b}',
    options: { variant: 'shake128', size: 5 },
    output: '106f50f16b',
  },
]

export const invalid = [{ input: 'abc', options: { variant: 'shake128', size: undefined } }]
