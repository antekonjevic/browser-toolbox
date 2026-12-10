import { bytesToBase64 } from '#lib/binary/base64.js'
import { toHex } from '#lib/crypto/hash.js'

export const outputLabel = 'Secret key'

export const options = [
  {
    id: 'bits',
    type: 'select',
    label: 'Size',
    data: [
      { value: '128', label: '128 bits' },
      { value: '192', label: '192 bits' },
      { value: '256', label: '256 bits' },
      { value: '384', label: '384 bits' },
      { value: '512', label: '512 bits' },
    ],
    default: '256',
  },
  {
    id: 'format',
    type: 'segmented',
    label: 'Written as',
    data: [
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
      { value: 'base64url', label: 'Base64 URL-safe' },
    ],
    default: 'hex',
  },
]

export function generate({ bits, format }, random) {
  const key = random.bytes(Number(bits) / 8)
  if (format === 'hex') return toHex(key)
  return bytesToBase64(key, { urlSafe: format === 'base64url' })
}

export const examples = [
  {
    options: { bits: '256', format: 'hex' },
    seed: 1,
    output: '72f0fd396070b0a9bf80ed531e5ee7fcd5ec4008cbd9a7ab3e71eba69c06a2b1',
    pattern: /^[0-9a-f]{64}$/,
  },
  {
    options: { bits: '128', format: 'base64' },
    seed: 1,
    output: 'cvD9OWBwsKm/gO1THl7n/A==',
    pattern: /^[A-Za-z0-9+/]{22}==$/,
  },
  {
    options: { bits: '512', format: 'base64url' },
    seed: 1,
    output:
      'cvD9OWBwsKm_gO1THl7n_NXsQAjL2aerPnHrppwGorE0L7DcqM8nlFyzlFbBY3ocQQAWs7HPZkjrmqmWwmUO7Q',
    pattern: /^[\w-]{86}$/,
  },
]
