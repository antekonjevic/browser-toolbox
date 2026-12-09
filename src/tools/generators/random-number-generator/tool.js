import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Numbers'

const LIMIT = Number.MAX_SAFE_INTEGER

export const options = [
  { id: 'min', type: 'number', label: 'From', default: 1, min: -LIMIT, max: LIMIT, integer: true },
  { id: 'max', type: 'number', label: 'To', default: 100, min: -LIMIT, max: LIMIT, integer: true },
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 1000, integer: true },
  { id: 'unique', type: 'switch', label: 'No repeats', default: false },
  { id: 'sort', type: 'switch', label: 'Sort the numbers', default: false },
]

/** Whole numbers from `min` to `max`, both included, each equally likely. */
export function generate({ min, max, count, unique, sort }, random) {
  if (min > max) throw new ToolError('“From” must not be larger than “To”.')
  const size = max - min + 1
  if (size > 2 ** 32) {
    throw new ToolError('The range is too wide: it can hold at most 4,294,967,296 numbers.')
  }
  if (unique && count > size) {
    throw new ToolError(
      `There are only ${size} different numbers from ${min} to ${max}; ask for fewer, or allow repeats.`,
    )
  }
  const numbers = []
  const seen = new Set()
  while (numbers.length < count) {
    const number = min + random.int(size)
    if (unique && seen.has(number)) continue
    seen.add(number)
    numbers.push(number)
  }
  if (sort) numbers.sort((a, b) => a - b)
  return numbers.join('\n')
}

export const examples = [
  { options: { min: 1, max: 100, count: 1 }, seed: 1, output: '90', pattern: /^(100|[1-9]\d?)$/ },
  {
    options: { min: 1, max: 6, count: 6, unique: true, sort: true },
    seed: 1,
    output: '1\n2\n3\n4\n5\n6',
    pattern: /^1\n2\n3\n4\n5\n6$/,
  },
  {
    options: { min: -5, max: 5, count: 4 },
    seed: 3,
    output: '2\n-3\n-2\n3',
    pattern: /^(-?[0-5](\n|$)){4}/,
  },
]

export const invalid = [
  { options: { min: 10, max: 1 } },
  { options: { min: 1, max: 3, count: 4, unique: true } },
  { options: { min: 0, max: 2 ** 32 } },
]
