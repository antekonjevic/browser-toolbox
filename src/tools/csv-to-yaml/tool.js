import { DELIMITER_FIELD, HEADER_FIELD } from '../../lib/csv.js'
import { readCsv, TYPES_FIELD } from '../../lib/data-formats.js'
import { writeYaml } from '../../lib/yaml-format.js'

export const inputLabel = 'CSV'
export const outputLabel = 'YAML'

export const options = [DELIMITER_FIELD, HEADER_FIELD, TYPES_FIELD]

export function run(input, { delimiter, header, types }) {
  const value = readCsv(input, { delimiter, header, types })
  return writeYaml(value)
}

export const examples = [
  {
    input: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
    output: '- name: Ada\n  age: 36\n  city: London\n- name: Alan\n  age: 41\n  city: Wilmslow',
  },
  {
    input: 'id;price;note\n7;9.50;"needs ""quotes"""',
    options: {
      types: false,
    },
    output: '- id: "7"\n  price: "9.50"\n  note: needs "quotes"',
  },
]

export const invalid = ['a,b\n"unclosed', 'a,b\n1,2,3']
