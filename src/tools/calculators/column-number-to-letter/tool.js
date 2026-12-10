import { ZERO_FIELD, columnLetters } from '#lib/math/columns.js'
import { eachLine } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Column number'
export const outputLabel = 'Column letters'

export const options = [ZERO_FIELD]

export const run = (input, { zero }) =>
  eachLine(input, (line) => {
    const digits = line.replaceAll(',', '')
    if (!/^\d+$/.test(digits)) {
      throw new ToolError(`“${line}” is not a column number: type a whole number, such as 28.`)
    }
    return columnLetters(Number(digits) + (zero ? 1 : 0))
  })

export const examples = [
  { input: '28', output: 'AB' },
  { input: '1\n26\n27\n16384', output: 'A\nZ\nAA\nXFD' },
  { input: '0\n27', options: { zero: true }, output: 'A\nAB' },
  { input: '18278', output: 'ZZZ' },
]

export const invalid = ['0', 'AB', '1.5', '-3']
