import { OUTPUT_DELIMITER_FIELD } from '#lib/data/csv.js'
import { readJsonValue, writeCsvValue } from '#lib/data/data-formats.js'

export const inputLabel = 'JSON'
export const outputLabel = 'CSV'

export const options = [
  OUTPUT_DELIMITER_FIELD,
  { id: 'writeHeader', type: 'switch', label: 'Header row', default: true },
]

export function run(input, { outputDelimiter, writeHeader }) {
  const value = readJsonValue(input)
  return writeCsvValue(value, { delimiter: outputDelimiter, header: writeHeader })
}

export const examples = [
  {
    input:
      '[\n  {"name": "Ada", "age": 36, "city": "London"},\n  {"name": "Alan", "age": 41, "city": "Wilmslow"}\n]',
    output: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
  },
  {
    input:
      '[\n  {"name": "Ada", "age": 36, "city": "London"},\n  {"name": "Alan", "age": 41, "city": "Wilmslow"}\n]',
    options: {
      outputDelimiter: ';',
    },
    output: 'name;age;city\nAda;36;London\nAlan;41;Wilmslow',
  },
]

export const invalid = ['{"name": "x",}', "{'single': 1}"]
