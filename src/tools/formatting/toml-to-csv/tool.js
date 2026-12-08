import { OUTPUT_DELIMITER_FIELD } from '#lib/data/csv.js'
import { writeCsvValue } from '#lib/data/data-formats.js'
import { readToml } from '#lib/data/toml-format.js'

export const inputLabel = 'TOML'
export const outputLabel = 'CSV'

export const options = [
  OUTPUT_DELIMITER_FIELD,
  { id: 'writeHeader', type: 'switch', label: 'Header row', default: true },
]

export function run(input, { outputDelimiter, writeHeader }) {
  const value = readToml(input)
  return writeCsvValue(value, { delimiter: outputDelimiter, header: writeHeader })
}

export const examples = [
  {
    input:
      '[[people]]\nname = "Ada"\nage = 36\ncity = "London"\n\n[[people]]\nname = "Alan"\nage = 41\ncity = "Wilmslow"',
    output: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
  },
  {
    input:
      '[[people]]\nname = "Ada"\nage = 36\ncity = "London"\n\n[[people]]\nname = "Alan"\nage = 41\ncity = "Wilmslow"',
    options: {
      outputDelimiter: ';',
    },
    output: 'name;age;city\nAda;36;London\nAlan;41;Wilmslow',
  },
]

export const invalid = ['name = ', '[table\nx = 1']
