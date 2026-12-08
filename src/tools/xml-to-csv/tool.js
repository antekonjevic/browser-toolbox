import { OUTPUT_DELIMITER_FIELD } from '../../lib/csv.js'
import { readXml, TYPES_FIELD, writeCsvValue } from '../../lib/data-formats.js'

export const inputLabel = 'XML'
export const outputLabel = 'CSV'

export const options = [
  TYPES_FIELD,
  OUTPUT_DELIMITER_FIELD,
  { id: 'writeHeader', type: 'switch', label: 'Header row', default: true },
]

export function run(input, { types, outputDelimiter, writeHeader }) {
  const value = readXml(input, { types })
  return writeCsvValue(value, { delimiter: outputDelimiter, header: writeHeader })
}

export const examples = [
  {
    input:
      '<people>\n  <person><name>Ada</name><age>36</age><city>London</city></person>\n  <person><name>Alan</name><age>41</age><city>Wilmslow</city></person>\n</people>',
    output: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
  },
  {
    input:
      '<people>\n  <person><name>Ada</name><age>36</age><city>London</city></person>\n  <person><name>Alan</name><age>41</age><city>Wilmslow</city></person>\n</people>',
    options: {
      outputDelimiter: ';',
    },
    output: 'name;age;city\nAda;36;London\nAlan;41;Wilmslow',
  },
]

export const invalid = ['<a><b></a>', '<a>x & y</a>']
