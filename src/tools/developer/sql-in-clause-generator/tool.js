import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Values, one per line'
export const outputLabel = 'IN clause'

export const options = [
  { id: 'column', type: 'text', label: 'Column name (optional)', default: '', placeholder: 'id' },
  {
    id: 'quotes',
    type: 'select',
    label: 'Quote',
    data: [
      { value: 'auto', label: 'Text, but not numbers' },
      { value: 'all', label: 'Every value' },
      { value: 'none', label: 'Nothing' },
    ],
    default: 'auto',
  },
  { id: 'unique', type: 'switch', label: 'Leave out repeats', default: true },
  { id: 'perLine', type: 'number', label: 'Values on a line', default: 10, min: 1, integer: true },
  {
    id: 'limit',
    type: 'number',
    label: 'Most values in one list',
    default: 1000,
    min: 1,
    integer: true,
  },
]

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?$/

export function run(input, { column, quotes, unique, perLine, limit }) {
  // A pasted column may also be one line with commas, or carry its own quotes.
  let values = input
    .split(/\r\n|\r|\n/)
    .flatMap((line) => (/^[^'"]*$/.test(line) ? line.split(',') : [line]))
    .map((value) => value.trim().replace(/,$/, '').trim())
    .map((value) => (/^(['"]).*\1$/.test(value) ? value.slice(1, -1) : value))
    .filter((value) => value !== '')
  if (unique) values = [...new Set(values)]
  if (values.length === 0) throw new ToolError('There are no values to list.')
  const written = values.map((value) =>
    quotes === 'none' || (quotes === 'auto' && NUMBER.test(value))
      ? value
      : `'${value.replace(/'/g, "''")}'`,
  )
  const name = column.trim()
  const lists = []
  for (let i = 0; i < written.length; i += limit) {
    const chunk = written.slice(i, i + limit)
    const lines = []
    for (let j = 0; j < chunk.length; j += perLine)
      lines.push(chunk.slice(j, j + perLine).join(', '))
    const inside = lines.length === 1 ? lines[0] : `\n  ${lines.join(',\n  ')}\n`
    lists.push(`${name === '' ? '' : `${name} `}IN (${inside})`)
  }
  // Oracle takes at most 1,000 values in one list, so a longer one is split.
  if (lists.length === 1) return lists[0]
  return name === '' ? lists.join('\n\n') : `(${lists.join('\n OR ')})`
}

export const examples = [
  { input: '101\n102\n103\n102', output: 'IN (101, 102, 103)' },
  {
    input: "Ada\nO'Brien\n42\n007\n'quoted'\n\"double\",\n\n",
    options: { column: 'name' },
    output: "name IN ('Ada', 'O''Brien', 42, '007', 'quoted', 'double')",
  },
  {
    input: '1, 2, 3, 4, 5, 6, 7',
    options: { column: 'id', perLine: 3, quotes: 'all' },
    output: "id IN (\n  '1', '2', '3',\n  '4', '5', '6',\n  '7'\n)",
  },
  {
    input: 'a\nb\nc\nd\ne',
    options: { column: 'code', limit: 2, quotes: 'none', unique: false },
    output: '(code IN (a, b)\n OR code IN (c, d)\n OR code IN (e))',
  },
  { input: '1\n2\n3', options: { limit: 2 }, output: 'IN (1, 2)\n\nIN (3)' },
]

export const invalid = [' \n , \n']
