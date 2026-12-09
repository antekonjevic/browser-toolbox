import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Text with secrets'
export const outputLabel = 'Masked text'

export const options = [
  {
    id: 'scope',
    type: 'select',
    label: 'Mask',
    data: [
      { value: 'line', label: 'Each line as a whole' },
      { value: 'value', label: 'Only the value after = or :' },
    ],
    default: 'line',
  },
  {
    id: 'start',
    type: 'number',
    label: 'Characters shown at the start',
    default: 4,
    min: 0,
    max: 20,
    step: 1,
  },
  {
    id: 'end',
    type: 'number',
    label: 'Characters shown at the end',
    default: 4,
    min: 0,
    max: 20,
    step: 1,
  },
  {
    id: 'mask',
    type: 'select',
    label: 'Mask character',
    data: [
      { value: '•', label: '• Dot' },
      { value: '*', label: '* Asterisk' },
      { value: 'x', label: 'x Letter x' },
      { value: '█', label: '█ Block' },
    ],
    default: '•',
  },
  {
    id: 'fixed',
    type: 'switch',
    label: 'Hide the length (always 8 mask characters)',
    default: false,
  },
]

const FIXED_LENGTH = 8

/**
 * A secret with its middle masked. At most half of it stays readable: a short
 * secret is masked completely.
 */
export function maskSecret(secret, { start, end, mask, fixed }) {
  const chars = Array.from(secret)
  const [head, tail] = chars.length >= (start + end) * 2 ? [start, end] : [0, 0]
  const hidden = fixed ? FIXED_LENGTH : chars.length - head - tail
  return (
    chars.slice(0, head).join('') + mask.repeat(hidden) + chars.slice(chars.length - tail).join('')
  )
}

/** Splits a text into what surrounds it and its core: [before, core, after]. */
function core(text) {
  const trimmed = text.trim()
  const at = text.indexOf(trimmed)
  return [text.slice(0, at), trimmed, text.slice(at + trimmed.length)]
}

/** A line such as `API_KEY="abc123",` with only the value masked. */
function maskValue(line, settings) {
  const at = line.search(/[=:]/)
  if (at === -1) return line
  let [before, value, after] = core(line.slice(at + 1))
  before = line.slice(0, at + 1) + before
  if (/[,;]$/.test(value)) {
    after = value.at(-1) + after
    value = value.slice(0, -1)
  }
  const quote = value[0]
  if (value.length >= 2 && (quote === '"' || quote === "'") && value.at(-1) === quote) {
    before += quote
    after = quote + after
    value = value.slice(1, -1)
  }
  return value === '' ? line : before + maskSecret(value, settings) + after
}

export function run(input, { scope, ...settings }) {
  return mapLines(input, (line) => {
    if (scope === 'value') return maskValue(line, settings)
    const [before, secret, after] = core(line)
    return before + maskSecret(secret, settings) + after
  })
}

export const examples = [
  {
    input: 'sk_live_51Hx9aB3cD4eF5gH6iJ7kL8mN\n\n  hunter2',
    output: 'sk_l•••••••••••••••••••••••••L8mN\n\n  •••••••',
  },
  {
    input:
      '# settings\nAPI_KEY="sk_live_51Hx9aB3cD4eF5gH6iJ7kL8mN"\nDB_PASSWORD=correct-horse-battery\n  "token": \'ghp_a1B2c3D4e5F6g7H8i9J0\',\nEMPTY=',
    options: { scope: 'value' },
    output:
      '# settings\nAPI_KEY="sk_l•••••••••••••••••••••••••L8mN"\nDB_PASSWORD=corr•••••••••••••tery\n  "token": \'ghp_••••••••••••••••i9J0\',\nEMPTY=',
  },
  {
    input: 'ghp_a1B2c3D4e5F6g7H8i9J0\npin: 4821',
    options: { start: 2, end: 0, mask: '*', fixed: true },
    output: 'gh********\npi********',
  },
]
