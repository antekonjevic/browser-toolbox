import { OUTPUT_DELIMITER_FIELD } from '#lib/data/csv.js'
import { writeCsvValue } from '#lib/data/data-formats.js'
import { readYaml } from '#lib/data/yaml-format.js'

export const inputLabel = 'YAML'
export const outputLabel = 'CSV'

export const options = [
  OUTPUT_DELIMITER_FIELD,
  { id: 'writeHeader', type: 'switch', label: 'Header row', default: true },
]

export function run(input, { outputDelimiter, writeHeader }) {
  const value = readYaml(input)
  return writeCsvValue(value, { delimiter: outputDelimiter, header: writeHeader })
}

export const examples = [
  {
    input: '- name: Ada\n  age: 36\n  city: London\n- name: Alan\n  age: 41\n  city: Wilmslow',
    output: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
  },
  {
    input: '- name: Ada\n  age: 36\n  city: London\n- name: Alan\n  age: 41\n  city: Wilmslow',
    options: {
      outputDelimiter: ';',
    },
    output: 'name;age;city\nAda;36;London\nAlan;41;Wilmslow',
  },
]

export const invalid = ['a: 1\n b: 2', 'key: [unclosed']
