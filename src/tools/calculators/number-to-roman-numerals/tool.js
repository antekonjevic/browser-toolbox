// Numbers as Roman numerals, a number on each line.
import { COMMA_RULE, commasFit } from '#lib/math/grouping.js'
import { toRoman } from '#lib/math/roman.js'
import { eachLine } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Numbers'
export const outputLabel = 'Roman numerals'

export const run = (input) =>
  eachLine(input, (line) => {
    if (!commasFit(line)) throw new ToolError(`\u{201c}${line}\u{201d}: ${COMMA_RULE}`)
    const digits = line.replace(/[,\s_]/g, '')
    if (!/^[+-]?\d+(\.\d+)?$/.test(digits)) {
      throw new ToolError(
        `\u{201c}${line}\u{201d} is not a number. Enter a whole number from 1 to 3,999,999.`,
      )
    }
    return toRoman(Number(digits))
  })

export const examples = [
  { input: '2026', output: 'MMXXVI' },
  { input: '1994\n4\n9\n40\n3999', output: 'MCMXCIV\nIV\nIX\nXL\nMMMCMXCIX' },
  {
    input: '4000\n14500\n1000000',
    output: 'I\u{305}V\u{305}\nX\u{305}I\u{305}V\u{305}D\nM\u{305}',
  },
]

export const invalid = ['0', '-5', '3.5', '4000000', 'twelve', '12\nabc', '1,5', '12,50']
