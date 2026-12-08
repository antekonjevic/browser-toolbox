import { DELIMITER_FIELD, HEADER_FIELD } from '../../lib/csv.js'
import { readCsv, TYPES_FIELD, writeJson } from '../../lib/data-formats.js'

export const inputLabel = 'CSV'
export const outputLabel = 'JSON'

export const options = [DELIMITER_FIELD, HEADER_FIELD, TYPES_FIELD]

export function run(input, { delimiter, header, types }) {
  const value = readCsv(input, { delimiter, header, types })
  return writeJson(value)
}

export const examples = [
  {
    input: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
    output:
      '[\n  {\n    "name": "Ada",\n    "age": 36,\n    "city": "London"\n  },\n  {\n    "name": "Alan",\n    "age": 41,\n    "city": "Wilmslow"\n  }\n]',
  },
  {
    input: 'id;price;note\n7;9.50;"needs ""quotes"""',
    options: {
      types: false,
    },
    output:
      '[\n  {\n    "id": "7",\n    "price": "9.50",\n    "note": "needs \\"quotes\\""\n  }\n]',
  },
]

export const invalid = ['a,b\n"unclosed', 'a,b\n1,2,3']
