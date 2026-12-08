import { DELIMITER_FIELD, HEADER_FIELD } from '#lib/data/csv.js'
import { findDuplicates } from '#lib/data/csv-tools.js'

export const inputLabel = 'CSV'

export const options = [
  {
    id: 'action',
    type: 'segmented',
    label: 'Result',
    default: 'list',
    data: [
      { value: 'list', label: 'List duplicates' },
      { value: 'remove', label: 'Remove duplicates' },
    ],
  },
  { id: 'columns', type: 'text', label: 'Compare columns (blank for all)', default: '' },
  { id: 'ignoreCase', type: 'switch', label: 'Ignore case', default: false },
  DELIMITER_FIELD,
  HEADER_FIELD,
]

export const run = (input, options) => findDuplicates(input, options)

const PEOPLE = 'email,name\nada@example.com,Ada\nalan@example.com,Alan\nada@example.com,Ada L.'

export const examples = [
  {
    input: PEOPLE,
    options: { columns: 'email' },
    output: '1 duplicate row (1 group):\n\nLines 2, 4: ada@example.com,Ada',
  },
  {
    input: PEOPLE,
    options: { columns: 'email', action: 'remove' },
    output: 'email,name\nada@example.com,Ada\nalan@example.com,Alan',
  },
]

export const invalid = [{ input: PEOPLE, options: { columns: 'phone' } }, 'a,"b']
