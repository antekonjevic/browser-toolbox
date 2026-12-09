import { toHex } from '#lib/crypto/hash.js'

export const outputLabel = 'Hex'

export const options = [
  { id: 'digits', type: 'number', label: 'Digits', default: 32, min: 1, max: 2048, integer: true },
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 100, integer: true },
  { id: 'uppercase', type: 'switch', label: 'Uppercase', default: false },
  { id: 'prefix', type: 'switch', label: '0x prefix', default: false },
]

export function generate({ digits, count, uppercase, prefix }, random) {
  const make = () => {
    // Two digits per random byte; an odd count drops the last digit.
    const hex = toHex(random.bytes(Math.ceil(digits / 2))).slice(0, digits)
    return (prefix ? '0x' : '') + (uppercase ? hex.toUpperCase() : hex)
  }
  return Array.from({ length: count }, make).join('\n')
}

export const examples = [
  {
    options: { digits: 32 },
    seed: 1,
    output: '72f0fd396070b0a9bf80ed531e5ee7fc',
    pattern: /^[0-9a-f]{32}$/,
  },
  {
    options: { digits: 6, count: 3, uppercase: true },
    seed: 1,
    output: '72F0FD\n396070\nB0A9BF',
    pattern: /^([0-9A-F]{6}(\n|$)){3}/,
  },
  { options: { digits: 5, prefix: true }, seed: 1, output: '0x72f0f', pattern: /^0x[0-9a-f]{5}$/ },
]
