import { DELIMITER_FIELD, HEADER_FIELD } from '../../lib/csv.js'
import { mergeColumns } from '../../lib/csv-tools.js'

export const inputLabel = 'CSV'

export const options = [
  {
    id: 'columns',
    type: 'text',
    label: 'Columns (names or numbers, comma-separated)',
    default: '1, 2',
  },
  { id: 'separator', type: 'text', label: 'Join with', default: ' ' },
  { id: 'name', type: 'text', label: 'New column name (blank to combine names)', default: '' },
  DELIMITER_FIELD,
  HEADER_FIELD,
]

export const run = (input, options) => mergeColumns(input, options)

export const examples = [
  {
    input: 'first,last,age\nAda,Lovelace,36\nAlan,Turing,41',
    options: { name: 'name' },
    output: 'name,age\nAda Lovelace,36\nAlan Turing,41',
  },
  {
    input: 'id;street;city\n1;10 Downing St;London',
    options: { columns: 'street, city', separator: ', ' },
    output: 'id;street_city\n1;10 Downing St, London',
  },
]

export const invalid = [{ input: 'a,b\n1,2', options: { columns: 'a' } }, 'a,"b']
