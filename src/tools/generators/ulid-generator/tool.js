import { ulid } from '#lib/crypto/ids.js'

export const outputLabel = 'ULIDs'

export const options = [
  { id: 'count', type: 'number', label: 'How many', default: 5, min: 1, max: 1000, integer: true },
  { id: 'lowercase', type: 'switch', label: 'Lowercase', default: false },
]

export function generate({ count, lowercase }, random, now) {
  const ids = Array.from({ length: count }, () => ulid(random, now))
  return (lowercase ? ids.map((id) => id.toLowerCase()) : ids).join('\n')
}

const ULID = '[0-7][0-9A-HJKMNP-TV-Z]{25}'

export const examples = [
  {
    options: { count: 2 },
    seed: 1,
    now: '2026-01-01T00:00:00Z',
    output: '01KDVDNA00S9KW8B6HWMPWK8PD\n01KDVDNA0002G165WXEMER3PA2',
    pattern: new RegExp(`^${ULID}\\n${ULID}$`),
  },
  {
    options: { count: 1, lowercase: true },
    seed: 2,
    output: '01kdvdna00mtca3a2dnnbczcb4',
    pattern: /^[0-7][0-9a-hjkmnp-tv-z]{25}$/,
  },
]
