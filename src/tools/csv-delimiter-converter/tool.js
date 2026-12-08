import { DELIMITER_FIELD, OUTPUT_DELIMITER_FIELD, parseCsv, writeCsv } from '../../lib/csv.js'
import { ToolError } from '../../lib/tool-error.js'

export const inputLabel = 'CSV'

export const options = [{ ...DELIMITER_FIELD, label: 'Input delimiter' }, OUTPUT_DELIMITER_FIELD]

export function run(input, { delimiter, outputDelimiter }) {
  if (input.trim() === '') throw new ToolError('There is no CSV to read.')
  return writeCsv(parseCsv(input, { delimiter }).rows, { delimiter: outputDelimiter })
}

export const examples = [
  {
    input: 'name;city;note\nAda;London;"Said ""hello"""\nAlan;Wilmslow;"a, b"',
    output: 'name,city,note\nAda,London,"Said ""hello"""\nAlan,Wilmslow,"a, b"',
  },
  {
    input: 'id,title\n1,"Tabs\tand, commas"\n2,Plain',
    options: { outputDelimiter: '\t' },
    output: 'id\ttitle\n1\t"Tabs\tand, commas"\n2\tPlain',
  },
]

export const invalid = ['a,"b\n1,2', 'a,"b"c']
