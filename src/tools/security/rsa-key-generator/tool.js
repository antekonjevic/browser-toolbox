import { RSA_SIZES, generateRsaPem } from '#lib/crypto/keys.js'

// The two keys come with an empty line between them, and are shown in a box each.
export const outputLabels = ['Private key', 'Public key']

export const options = [
  {
    id: 'bits',
    type: 'segmented',
    label: 'Key size',
    data: RSA_SIZES.map((size) => ({ value: String(size), label: `${size} bits` })),
    default: '2048',
  },
  {
    id: 'format',
    type: 'select',
    label: 'Private key format',
    data: [
      { value: 'pkcs8', label: 'PKCS #8 (BEGIN PRIVATE KEY)' },
      { value: 'pkcs1', label: 'PKCS #1 (BEGIN RSA PRIVATE KEY)' },
    ],
    default: 'pkcs8',
  },
]

export async function generate({ bits, format }) {
  const { privateKey, publicKey } = await generateRsaPem(Number(bits), format === 'pkcs1')
  return `${privateKey}\n\n${publicKey}`
}

const LINE = '[A-Za-z0-9+/]{64}\\n'
const LAST = '[A-Za-z0-9+/]+={0,2}\\n'
const block = (label, lines) =>
  `-----BEGIN ${label}-----\\n(?:${LINE}){${lines}}${LAST}-----END ${label}-----`
const pair = (label, privateLines, publicLines) =>
  new RegExp(`^${block(label, privateLines)}\\n\\n${block('PUBLIC KEY', publicLines)}$`)

// The browser makes the key itself, so no example can say which key comes out: only its shape.
export const examples = [
  { options: { bits: '2048' }, seed: 1, pattern: pair('PRIVATE KEY', '24,26', 6) },
  {
    options: { bits: '2048', format: 'pkcs1' },
    seed: 1,
    pattern: pair('RSA PRIVATE KEY', '24,25', 6),
  },
  { options: { bits: '3072' }, seed: 1, pattern: pair('PRIVATE KEY', '36,38', 8) },
]

export const invalid = []
