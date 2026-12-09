import { UNIQUE_FIELD, foundList } from '#lib/text/extract.js'

export const inputLabel = 'Text'
export const outputLabel = 'Phone numbers'

export const options = [
  UNIQUE_FIELD,
  {
    id: 'digits',
    type: 'switch',
    label: 'Digits only (a leading + stays)',
    default: false,
  },
  {
    id: 'shortest',
    type: 'number',
    label: 'Fewest digits in a number',
    default: 7,
    min: 5,
    max: 15,
    step: 1,
  },
]

// Starts with +, ( or a digit; then digits with the usual separators between them.
const CANDIDATE = /(?<![\p{L}\p{N}])(?:\+|\(\d|\d)[\d \t().\-–/]*\d(?![\p{L}\p{N}])/gu
const DATE = /^\d{4}[-./]\d{1,2}[-./]\d{1,2}$|^\d{1,2}[-./]\d{1,2}[-./]\d{2,4}$/
const IP_ADDRESS = /^\d{1,3}(\.\d{1,3}){3}$/
// International numbers have at most 15 digits.
const LONGEST = 15

const digitsOf = (text) => text.replace(/\D/g, '')

/** A candidate with a bracket that never closes is two numbers: "555 0100 (555 0199". */
function split(candidate) {
  const open = candidate.lastIndexOf('(')
  if (open === -1 || candidate.includes(')', open)) return [candidate]
  return [candidate.slice(0, open).replace(/[^\d)]+$/, ''), candidate.slice(open + 1)]
}

/** Everything in a text that is written like a phone number. */
export function findPhoneNumbers(text, shortest = 7) {
  const found = []
  for (const [candidate] of text.matchAll(CANDIDATE)) {
    for (const number of split(candidate)) {
      const length = digitsOf(number).length
      if (length < shortest || length > LONGEST) continue
      if (DATE.test(number) || IP_ADDRESS.test(number)) continue
      found.push(number)
    }
  }
  return found
}

export function run(input, { unique, digits, shortest }) {
  const numbers = findPhoneNumbers(input, shortest).map((number) =>
    digits ? (number.startsWith('+') ? '+' : '') + digitsOf(number) : number,
  )
  // The same number written with other separators is a repeat.
  const key = (number) => digitsOf(number)
  return foundList(
    numbers,
    { unique, sort: false },
    'Nothing in this text is written like a phone number.',
    key,
  ).join('\n')
}

export const examples = [
  {
    input:
      'Call +1 (555) 010-9999 or 020 7946 0958 before 2026-12-08. Fax: 555.010.9999, ext. 12. Server 192.168.1.10, order 123456.',
    output: '+1 (555) 010-9999\n020 7946 0958\n555.010.9999',
  },
  {
    input: 'Office: +44 20 7946 0958 / mobile: (555) 010-9999 / again +44-20-7946-0958',
    options: { digits: true },
    output: '+442079460958\n5550109999',
  },
  {
    input: 'Short codes: 55501 and 555 0100 (555 0199 is new',
    options: { shortest: 5, unique: false },
    output: '55501\n555 0100\n555 0199',
  },
]

export const invalid = ['Room 12, 3 pm, 2026-12-08.']
