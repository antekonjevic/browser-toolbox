import { NANOID_ALPHABETS, randomString } from '#lib/crypto/ids.js'

export const outputLabel = 'IDs'

export const options = [
  { id: 'length', type: 'number', label: 'Length', default: 21, min: 2, max: 256, integer: true },
  {
    id: 'alphabet',
    type: 'select',
    label: 'Characters',
    data: [
      { value: 'urlSafe', label: 'URL-safe (A–Z, a–z, 0–9, _ and -)' },
      { value: 'alphanumeric', label: 'Letters and digits' },
      { value: 'lowercase', label: 'Lowercase letters and digits' },
      { value: 'noLookalikes', label: 'No look-alikes (no 1, l, I, 0, O)' },
      { value: 'numbers', label: 'Digits only' },
      { value: 'hex', label: 'Hexadecimal' },
    ],
    default: 'urlSafe',
  },
  { id: 'count', type: 'number', label: 'How many', default: 5, min: 1, max: 1000, integer: true },
]

export function generate({ length, alphabet, count }, random) {
  const make = () => randomString(random, NANOID_ALPHABETS[alphabet], length)
  return Array.from({ length: count }, make).join('\n')
}

export const examples = [
  { options: { count: 1 }, seed: 1, output: '5pT8IrmxcUWczIWtAiwhG', pattern: /^[\w-]{21}$/ },
  {
    options: { length: 10, alphabet: 'noLookalikes', count: 3 },
    seed: 1,
    output: 'FEC48zKHYN\n4xERe7JQNe\na8xBUkVB7K',
    pattern: /^([3-9A-HJ-NP-RT-Ya-kmnp-rtw-z]{10}(\n|$)){3}/,
  },
]
