import { parseBytes, validateUtf8 } from '#lib/binary/bytes.js'

export const inputLabel = 'Bytes in hex'
export const outputLabel = 'Result'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function run(input) {
  const bytes = parseBytes(input, 16)
  const result = validateUtf8(bytes)
  if (result.problem === undefined) {
    return `Valid UTF-8: ${plural(bytes.length, 'byte')}, ${plural(result.characters, 'character')}.`
  }
  return `Not valid UTF-8. At byte ${result.index + 1}: ${result.problem}.`
}

export const examples = [
  { input: '48 69 20 f0 9f 91 8d', output: 'Valid UTF-8: 7 bytes, 4 characters.' },
  { input: '61 ff', output: 'Not valid UTF-8. At byte 2: 0xff never appears in UTF-8.' },
  {
    input: 'e2 82',
    output: 'Not valid UTF-8. At byte 3: the character that starts with 0xe2 is cut off.',
  },
  { input: '41', output: 'Valid UTF-8: 1 byte, 1 character.' },
]

export const invalid = ['zz', '123']
