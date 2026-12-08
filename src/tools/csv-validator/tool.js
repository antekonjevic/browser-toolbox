import { DELIMITER_FIELD, HEADER_FIELD } from '../../lib/csv.js'
import { validateCsv } from '../../lib/csv-tools.js'

export const inputLabel = 'CSV'
export const outputLabel = 'Report'

export const options = [DELIMITER_FIELD, HEADER_FIELD]

export const run = (input, options) => validateCsv(input, options)

export const examples = [
  {
    input: 'id,name,email\n1,Ada,ada@example.com\n2,"Lovelace, Ada",ada@example.org',
    output: 'Valid CSV.\n\nDelimiter: comma\nRows: a header and 2 data rows\nColumns: 3',
  },
  {
    input: 'id;name;id\n1;Ada;7',
    output:
      'Valid CSV.\n\nDelimiter: semicolon\nRows: a header and 1 data row\nColumns: 3\n\nWarning: the header "id" is used 2 times (columns 1, 3).',
  },
]

export const invalid = ['id,name\n1,Ada,extra', 'id,name\n1,"Ada']
