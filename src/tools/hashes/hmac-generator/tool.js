import { base64ToBytes } from '#lib/binary/base64.js'
import { parseBytes, utf8 } from '#lib/binary/bytes.js'
import { HASH_FORMAT_FIELD, HMAC_HASHES, formatDigest, hmac } from '#lib/crypto/hash.js'

export const inputLabel = 'Message'
export const outputLabel = 'HMAC'

export const options = [
  { id: 'key', type: 'text', label: 'Secret key', default: '' },
  {
    id: 'keyFormat',
    type: 'select',
    label: 'Key is written as',
    data: [
      { value: 'text', label: 'Text' },
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
    ],
    default: 'text',
  },
  {
    id: 'hash',
    type: 'select',
    label: 'Hash',
    data: HMAC_HASHES.map((name) => ({ value: name, label: name })),
    default: 'SHA-256',
  },
  HASH_FORMAT_FIELD,
]

const readKey = { text: utf8, hex: (key) => parseBytes(key, 16), base64: base64ToBytes }

export async function run(input, { key, keyFormat, hash, format }) {
  return formatDigest(await hmac(hash, readKey[keyFormat](key), utf8(input)), format)
}

// RFC 4231, test cases 2 and 1; RFC 2202, test case 2.
export const examples = [
  {
    input: 'what do ya want for nothing?',
    options: { key: 'Jefe' },
    output: '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
  },
  {
    input: 'Hi There',
    options: { key: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b', keyFormat: 'hex', hash: 'SHA-512' },
    output:
      '87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854',
  },
  {
    input: 'what do ya want for nothing?',
    options: { key: 'SmVmZQ==', keyFormat: 'base64', hash: 'SHA-1', format: 'base64' },
    output: '7/zfauXrL6LSdBbV8YTfnCWafHk=',
  },
]

export const invalid = [
  'no key yet',
  { input: 'x', options: { key: 'xyz', keyFormat: 'hex' } },
  { input: 'x', options: { key: '!!!', keyFormat: 'base64' } },
]
