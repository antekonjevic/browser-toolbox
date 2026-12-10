import { ZERO_FIELD, columnNumber } from '#lib/math/columns.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Column letters'
export const outputLabel = 'Column number'

export const options = [ZERO_FIELD]

export const run = (input, { zero }) =>
  eachLine(input, (line) => String(columnNumber(line) - (zero ? 1 : 0)))

export const examples = [
  { input: 'AB', output: '28' },
  { input: 'A\nZ\nAA\nXFD', output: '1\n26\n27\n16384' },
  { input: 'A\nAB', options: { zero: true }, output: '0\n27' },
  { input: 'ZZZ', output: '18278' },
]

export const invalid = ['B12', '12', 'A B', 'ABCDEFGHIJK']
