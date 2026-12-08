import { DELIMITER_FIELD, HEADER_FIELD } from '../../lib/csv.js'
import { splitColumn } from '../../lib/csv-tools.js'

export const inputLabel = 'CSV'

export const options = [
  { id: 'column', type: 'text', label: 'Column (name or number)', default: '1' },
  { id: 'separator', type: 'text', label: 'Split at', default: ' ' },
  {
    id: 'limit',
    type: 'number',
    label: 'Most parts (0 for no limit)',
    default: 0,
    min: 0,
    max: 1000,
    integer: true,
  },
  DELIMITER_FIELD,
  HEADER_FIELD,
]

export const run = (input, options) => splitColumn(input, options)

export const examples = [
  {
    input: 'name,age\nAda Lovelace,36\nAlan Turing,41',
    output: 'name_1,name_2,age\nAda,Lovelace,36\nAlan,Turing,41',
  },
  {
    input: 'id;date\n1;2024-01-15\n2;2023-12-01',
    options: { column: 'date', separator: '-', limit: 2 },
    output: 'id;date_1;date_2\n1;2024;01-15\n2;2023;12-01',
  },
]

export const invalid = [{ input: 'a,b\n1,2', options: { column: 'c' } }, 'a,"b']
