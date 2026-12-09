// Code 128 (ISO/IEC 15417): every printable ASCII character, with digits in
// pairs where that is shorter. A symbol is a start character, the data, a
// check character and the stop pattern; each character is 11 modules wide.
import { ToolError } from '#toolkit/tool-error.js'

// Bar and space widths of characters 0 to 105, six digits each (bar first).
const WIDTHS =
  '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(
    /.{6}/g,
  )
const STOP = '2331112'
const START_B = 104
const START_C = 105
const TO_B = 100
const TO_C = 99

const digitsAt = (text, i) => /^\d*/.exec(text.slice(i))[0].length

/**
 * The character values for the text, start character included. Code set B
 * writes one character each; code set C writes two digits as one character,
 * and is used where a run of digits is long enough to pay for the switch
 * (4 at either end of the data, 6 in the middle).
 */
export function code128Values(text) {
  if (text === '') throw new ToolError('Enter the text for the barcode.')
  const bad = Array.from(text).find((char) => char < ' ' || char > '~')
  if (bad !== undefined) {
    throw new ToolError(
      `Code 128 holds the letters, digits and punctuation of a US keyboard; “${bad}” is not one of them.`,
    )
  }
  const startsWithDigits = digitsAt(text, 0)
  let set = startsWithDigits >= 4 || (startsWithDigits === 2 && text.length === 2) ? 'C' : 'B'
  const values = [set === 'C' ? START_C : START_B]
  let i = 0
  while (i < text.length) {
    const run = digitsAt(text, i)
    if (set === 'C') {
      if (run >= 2) {
        values.push(Number(text.slice(i, i + 2)))
        i += 2
      } else {
        values.push(TO_B)
        set = 'B'
      }
    } else if (run >= (i + run === text.length ? 4 : 6)) {
      // An odd run gives its first digit to set B, so the pairs come out whole.
      if (run % 2 === 1) values.push(text.charCodeAt(i++) - 32)
      values.push(TO_C)
      set = 'C'
    } else {
      values.push(text.charCodeAt(i++) - 32)
    }
  }
  return values
}

/** The check character: the weighted sum of the values, modulo 103. */
export function code128Check(values) {
  return values.reduce((sum, value, i) => sum + value * Math.max(i, 1), 0) % 103
}

/** The whole symbol as a string of modules: "1" is a bar, "0" a space. */
export function code128(text) {
  const values = code128Values(text)
  const widths = [...values, code128Check(values)].map((value) => WIDTHS[value]).join('') + STOP
  return Array.from(widths, (width, i) => (i % 2 === 0 ? '1' : '0').repeat(Number(width))).join('')
}
