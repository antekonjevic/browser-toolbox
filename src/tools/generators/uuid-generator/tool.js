import { uuidV4, uuidV7 } from '#lib/crypto/uuid.js'

export const outputLabel = 'UUIDs'

export const options = [
  {
    id: 'version',
    type: 'segmented',
    label: 'Version',
    data: [
      { value: '4', label: 'v4 (random)' },
      { value: '7', label: 'v7 (time-ordered)' },
    ],
    default: '4',
  },
  { id: 'count', type: 'number', label: 'How many', default: 5, min: 1, max: 1000, integer: true },
]

export function generate({ version, count }, random, now) {
  const make = version === '7' ? () => uuidV7(random, now) : () => uuidV4(random)
  return Array.from({ length: count }, make).join('\n')
}

const uuid = (version) =>
  `[0-9a-f]{8}-[0-9a-f]{4}-${version}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}`

export const examples = [
  {
    options: { version: '4', count: 1 },
    seed: 1,
    output: '72f0fd39-6070-40a9-bf80-ed531e5ee7fc',
    pattern: new RegExp(`^${uuid(4)}$`),
  },
  {
    options: { version: '7', count: 2 },
    seed: 1,
    now: '2026-01-01T00:00:00Z',
    output: '019b76da-a800-70a9-bf80-ed531e5ee7fc\n019b76da-a800-77ab-be71-eba69c06a2b1',
    pattern: new RegExp(`^${uuid(7)}\\n${uuid(7)}$`),
  },
]
