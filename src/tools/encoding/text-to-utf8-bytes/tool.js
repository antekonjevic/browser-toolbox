import { formatBytes, utf8 } from '#lib/binary/bytes.js'

export const inputLabel = 'Text'
export const outputLabel = 'UTF-8 bytes'

export const options = [
  {
    id: 'format',
    type: 'segmented',
    label: 'Show as',
    data: [
      { value: 'characters', label: 'Per character' },
      { value: 'hex', label: 'Hex' },
      { value: 'decimal', label: 'Decimal' },
      { value: 'escaped', label: '\\x escapes' },
    ],
    default: 'characters',
  },
]

// Control characters such as a line break are shown as an escape, not as themselves.
const visible = (char) => (/\p{Cc}/u.test(char) ? JSON.stringify(char).slice(1, -1) : char)

const codePoint = (char) => `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`

export function run(input, { format }) {
  if (format === 'characters') {
    return Array.from(input, (char) =>
      [visible(char), codePoint(char), formatBytes(utf8(char), 16)].join('\t'),
    ).join('\n')
  }
  const bytes = utf8(input)
  if (format === 'decimal') return formatBytes(bytes, 10)
  if (format === 'escaped') return formatBytes(bytes, 16, { separator: '' }).replace(/../g, '\\x$&')
  return formatBytes(bytes, 16)
}

export const examples = [
  {
    input: 'aé€👍',
    output: 'a\tU+0061\t61\né\tU+00E9\tc3 a9\n€\tU+20AC\te2 82 ac\n👍\tU+1F44D\tf0 9f 91 8d',
  },
  { input: 'é\n', output: 'é\tU+00E9\tc3 a9\n\\n\tU+000A\t0a' },
  { input: 'aé', options: { format: 'hex' }, output: '61 c3 a9' },
  { input: 'aé', options: { format: 'decimal' }, output: '97 195 169' },
  { input: 'aé', options: { format: 'escaped' }, output: '\\x61\\xc3\\xa9' },
]
