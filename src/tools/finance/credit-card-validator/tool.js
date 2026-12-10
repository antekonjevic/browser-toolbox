import { checkCard, formatCard } from '#lib/money/cards.js'
import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Card number, or several on a line each'
export const outputLabel = 'Result'

// What is echoed of a line that is no number at all.
const SHOWN = 40

function report(line) {
  const { valid, problem, digits, network } = checkCard(line)
  if (!digits) {
    const written = line.trim()
    return `${written.length > SHOWN ? `${written.slice(0, SHOWN)}…` : written}\nNot valid: ${problem}.`
  }
  let verdict = `Not valid: ${problem}.`
  if (valid) {
    verdict = network
      ? `Valid: it passes the Luhn check, and ${network} uses this length.`
      : 'Passes the Luhn check. Its first digits are not those of a network this page knows.'
  }
  return [
    formatCard(digits),
    verdict,
    `Network: ${network ?? 'not known'}`,
    `Length: ${digits.length} digits`,
  ].join('\n')
}

export const run = (input) =>
  splitLines(input)
    .filter((line) => line.trim() !== '')
    .map(report)
    .join('\n\n')

export const examples = [
  {
    input: '4111 1111 1111 1111',
    output:
      '4111 1111 1111 1111\nValid: it passes the Luhn check, and Visa uses this length.\nNetwork: Visa\nLength: 16 digits',
  },
  {
    input: '5555-5555-5555-4444\n5555 5555 5555 4445',
    output:
      '5555 5555 5555 4444\nValid: it passes the Luhn check, and Mastercard uses this length.\nNetwork: Mastercard\nLength: 16 digits\n\n5555 5555 5555 4445\nNot valid: it fails the Luhn check. After these first 15 digits the last one would be 4, so a digit is mistyped or two have changed places.\nNetwork: Mastercard\nLength: 16 digits',
  },
  {
    input: '378282246310005',
    output:
      '3782 822463 10005\nValid: it passes the Luhn check, and American Express uses this length.\nNetwork: American Express\nLength: 15 digits',
  },
  {
    input: '4111 1111 1111 11',
    output:
      '4111 111111 1111\nNot valid: Visa numbers have 13, 16 or 19 digits, and this has 14.\nNetwork: Visa\nLength: 14 digits',
  },
  {
    input: '9999 9999 9999 9995',
    output:
      '9999 9999 9999 9995\nPasses the Luhn check. Its first digits are not those of a network this page knows.\nNetwork: not known\nLength: 16 digits',
  },
  {
    input: '30569309025904\n6011111111111117\n3530111333300000',
    output:
      '3056 930902 5904\nValid: it passes the Luhn check, and Diners Club uses this length.\nNetwork: Diners Club\nLength: 14 digits\n\n6011 1111 1111 1117\nValid: it passes the Luhn check, and Discover uses this length.\nNetwork: Discover\nLength: 16 digits\n\n3530 1113 3330 0000\nValid: it passes the Luhn check, and JCB uses this length.\nNetwork: JCB\nLength: 16 digits',
  },
  {
    input: 'card ending 4444',
    output:
      'card ending 4444\nNot valid: a card number has digits only, with spaces or dashes between them at most.',
  },
  {
    input: '4111 1111',
    output:
      '4111 1111\nNot valid: a card number has 12 to 19 digits, and this has 8.\nNetwork: Visa\nLength: 8 digits',
  },
]
