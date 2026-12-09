// EAN-13 and UPC-A, the barcodes on retail products (ISO/IEC 15420). A UPC-A
// is an EAN-13 whose first digit is 0.
import { ToolError } from '#toolkit/tool-error.js'

// The seven modules of each digit in the left-hand "L" set. The "R" set is its
// complement, and the "G" set is R written backwards.
const L = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
]
const complement = (code) => Array.from(code, (bit) => (bit === '1' ? '0' : '1')).join('')
const R = L.map(complement)
const G = R.map((code) => Array.from(code).reverse().join(''))
// The first digit is not drawn: it chooses L or G for each of the next six.
const PARITY = [
  'LLLLLL',
  'LLGLGG',
  'LLGGLG',
  'LLGGGL',
  'LGLLGG',
  'LGGLLG',
  'LGGGLL',
  'LGLGLG',
  'LGLGGL',
  'LGGLGL',
]

/** The check digit of a GTIN: weights 3 and 1 from the right. */
export function gtinCheckDigit(digits) {
  const sum = Array.from(digits)
    .reverse()
    .reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 3 : 1), 0)
  return String((10 - (sum % 10)) % 10)
}

/**
 * Reads the digits of a barcode of `length` digits (13 for EAN-13, 12 for
 * UPC-A). The last digit may be left out and is then worked out; when it is
 * given, it has to be right.
 */
export function readGtin(text, length, name) {
  const digits = text.replace(/[\s-]/g, '')
  if (!/^\d+$/.test(digits) || (digits.length !== length && digits.length !== length - 1)) {
    throw new ToolError(
      `${name} has ${length} digits. Enter all ${length}, or the first ${length - 1} to have the check digit worked out.`,
    )
  }
  const body = digits.slice(0, length - 1)
  const check = gtinCheckDigit(body)
  if (digits.length === length && digits.at(-1) !== check) {
    throw new ToolError(
      `The last digit should be ${check}, not ${digits.at(-1)}: it is a check digit worked out from the others. Check the number for a typo.`,
    )
  }
  return body + check
}

/** The 95 modules of an EAN-13: guard, six digits, guard, six digits, guard. */
export function ean13(digits) {
  const parity = PARITY[Number(digits[0])]
  const left = Array.from(
    digits.slice(1, 7),
    (digit, i) => (parity[i] === 'L' ? L : G)[Number(digit)],
  )
  const right = Array.from(digits.slice(7), (digit) => R[Number(digit)])
  return `101${left.join('')}01010${right.join('')}101`
}
