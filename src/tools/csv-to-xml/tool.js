import { DELIMITER_FIELD, HEADER_FIELD } from '../../lib/csv.js'
import { readCsv, TYPES_FIELD, writeXml } from '../../lib/data-formats.js'

export const inputLabel = 'CSV'
export const outputLabel = 'XML'

export const options = [DELIMITER_FIELD, HEADER_FIELD, TYPES_FIELD]

export function run(input, { delimiter, header, types }) {
  const value = readCsv(input, { delimiter, header, types })
  return writeXml({ rows: { row: value } })
}

export const examples = [
  {
    input: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
    output:
      '<?xml version="1.0" encoding="UTF-8"?>\n<rows>\n  <row>\n    <name>Ada</name>\n    <age>36</age>\n    <city>London</city>\n  </row>\n  <row>\n    <name>Alan</name>\n    <age>41</age>\n    <city>Wilmslow</city>\n  </row>\n</rows>',
  },
  {
    input: 'id;price;note\n7;9.50;"needs ""quotes"""',
    options: {
      types: false,
    },
    output:
      '<?xml version="1.0" encoding="UTF-8"?>\n<rows>\n  <row>\n    <id>7</id>\n    <price>9.50</price>\n    <note>needs "quotes"</note>\n  </row>\n</rows>',
  },
]

export const invalid = ['a,b\n"unclosed', 'a,b\n1,2,3']
