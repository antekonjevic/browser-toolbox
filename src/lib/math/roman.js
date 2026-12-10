// Roman numerals in the standard form: subtractive (IV, not IIII), and above
// 3,999 with a line over a letter to multiply it by a thousand.
import { ToolError } from '#toolkit/tool-error.js'

const LETTERS = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]
const VALUES = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
const OVERLINE = '\u{305}'
export const LARGEST = 3_999_999

/** 1 to 3,999 in letters. */
function plain(number) {
  let rest = number
  let text = ''
  for (const [value, letters] of LETTERS) {
    while (rest >= value) {
      text += letters
      rest -= value
    }
  }
  return text
}

/** A whole number from 1 to 3,999,999 as a Roman numeral. */
export function toRoman(number) {
  if (!Number.isInteger(number) || number < 1 || number > LARGEST) {
    throw new ToolError(
      number === 0
        ? 'Roman numerals have no zero. Enter a whole number from 1 to 3,999,999.'
        : `${number} cannot be written in Roman numerals. Enter a whole number from 1 to 3,999,999.`,
    )
  }
  // Up to 3,999 the thousands are plain Ms; above, the thousands are a numeral of their own under a line.
  if (number <= 3999) return plain(number)
  const thousands = [...plain(Math.floor(number / 1000))].map((letter) => letter + OVERLINE)
  return thousands.join('') + plain(number % 1000)
}

/** The number a Roman numeral stands for. Small letters are read too; other forms than the standard one are refused. */
export function fromRoman(text) {
  const numeral = text.trim().toUpperCase()
  if (numeral === '') throw new ToolError('Type a Roman numeral, such as MMXXVI.')
  const values = []
  let lined = false
  for (const letter of numeral) {
    if (letter === OVERLINE && values.length > 0 && !lined) {
      values[values.length - 1] *= 1000
      lined = true
    } else if (VALUES[letter]) {
      values.push(VALUES[letter])
      lined = false
    } else {
      throw new ToolError(
        `\u{201c}${text.trim()}\u{201d} is not a Roman numeral: the letters are I, V, X, L, C, D and M.`,
      )
    }
  }
  // Read from the right, a letter smaller than one already seen is taken away.
  // For a numeral that is not standard this is what its writer most likely meant.
  let number = 0
  let largest = 0
  for (const value of values.reverse()) {
    number += value < largest ? -value : value
    largest = Math.max(largest, value)
  }
  if (number < 1 || number > LARGEST || toRoman(number) !== numeral) {
    const standard =
      number >= 1 && number <= LARGEST ? ` ${number} is written ${toRoman(number)}.` : ''
    throw new ToolError(
      `\u{201c}${text.trim()}\u{201d} is not a Roman numeral in the standard form.${standard}`,
    )
  }
  return number
}
