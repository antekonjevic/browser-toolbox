import { DELIMITER_FIELD, HEADER_FIELD } from '#lib/data/csv.js'
import { readCsv, TYPES_FIELD } from '#lib/data/data-formats.js'
import { writeToml } from '#lib/data/toml-format.js'

export const inputLabel = 'CSV'
export const outputLabel = 'TOML'

export const options = [DELIMITER_FIELD, HEADER_FIELD, TYPES_FIELD]

export function run(input, { delimiter, header, types }) {
  const value = readCsv(input, { delimiter, header, types })
  return writeToml({ rows: value })
}

export const examples = [
  {
    input: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
    output:
      '[[rows]]\nname = "Ada"\nage = 36\ncity = "London"\n\n[[rows]]\nname = "Alan"\nage = 41\ncity = "Wilmslow"',
  },
  {
    input: 'id;price;note\n7;9.50;"needs ""quotes"""',
    options: {
      types: false,
    },
    output: '[[rows]]\nid = "7"\nprice = "9.50"\nnote = "needs \\"quotes\\""',
  },
]

export const invalid = ['a,b\n"unclosed', 'a,b\n1,2,3']
