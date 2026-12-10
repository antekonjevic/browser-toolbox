// Numbers in plain and in scientific writing, kept as their decimal digits so
// that no digit is lost to binary arithmetic.
import { COMMA_RULE, commasFit } from './grouping.js'
import { ToolError } from '#toolkit/tool-error.js'

const SUPERSCRIPTS = '\u{2070}\u{b9}\u{b2}\u{b3}\u{2074}\u{2075}\u{2076}\u{2077}\u{2078}\u{2079}'
const SUPER_MINUS = '\u{207b}'
const SUPER_PLUS = '\u{207a}'
const RAISED = new RegExp(`[${SUPERSCRIPTS}${SUPER_MINUS}${SUPER_PLUS}]+`, 'gu')
// Past this a number is longer than anyone can use, and a typing mistake is more likely.
export const LARGEST_EXPONENT = 100_000

/** Raised digits as plain ones after a caret: "10⁻⁵" becomes "10^-5". */
function lower(text) {
  return text.replace(RAISED, (raised) => {
    const plain = [...raised]
      .map((sign) => {
        if (sign === SUPER_MINUS) return '-'
        if (sign === SUPER_PLUS) return '+'
        return SUPERSCRIPTS.indexOf(sign)
      })
      .join('')
    return `^${plain}`
  })
}

const NUMBER =
  /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+)|[x*\u{d7}\u{b7}\u{22c5}]?10(?:\^|\*\*)\(?([+-]?\d+)\)?)?$/iu

/**
 * Reads "123,456.7", "1.5e-7", "1.5 × 10^7", "1.5x10⁷" or "10^5". Returns
 * `{ negative, digits, exponent }`: the number is `digits` (a whole number as
 * a string, without leading zeros) times ten to the power `exponent`. Zeros
 * written after a decimal point are kept, as they say how exact the number is.
 */
export function readDecimal(text) {
  if (!commasFit(text)) throw new ToolError(`\u{201c}${text.trim()}\u{201d}: ${COMMA_RULE}`)
  const clean = lower(text.trim())
    .replace(/[\s,_']/g, '')
    .replace(/\u{2212}/gu, '-')
    .replace(/\^\^/g, '^')
  const parts = NUMBER.exec(clean)
  const power = parts && (parts[4] ?? parts[5])
  // "10^5" has no digits before the ten; anything else needs some.
  const bare = parts && parts[2] === '' && parts[3] === undefined
  if (!parts || (bare && parts[5] === undefined) || (parts[2] === '' && parts[3] === '')) {
    throw new ToolError(
      `\u{201c}${text.trim()}\u{201d} is not a number. Write it as 123456, 0.00012, 1.5e-7 or 1.5 \u{d7} 10^7.`,
    )
  }
  const whole = bare ? '1' : parts[2]
  const fraction = parts[3] ?? ''
  const exponent = Number(power ?? 0) - fraction.length
  if (Math.abs(exponent) > LARGEST_EXPONENT) {
    throw new ToolError(`The power of ten is out of reach: the limit is ${LARGEST_EXPONENT}.`)
  }
  return {
    negative: parts[1] === '-',
    digits: (whole + fraction).replace(/^0+(?=\d)/, ''),
    exponent,
  }
}

/** Half up, on the digits themselves: "12345" to 3 digits is ["123", 2 digits dropped]. */
function roundDigits(digits, keep) {
  if (digits.length <= keep)
    return { digits: digits.padEnd(keep, '0'), shift: digits.length - keep }
  const kept = digits.slice(0, keep)
  if (digits[keep] < '5') return { digits: kept, shift: digits.length - keep }
  // Add one to the last digit kept, carrying to the left.
  const up = [...kept]
  let at = up.length - 1
  while (at >= 0 && up[at] === '9') {
    up[at] = '0'
    at -= 1
  }
  if (at < 0) {
    // 999 became 1000: one digit more, so one more is dropped.
    return { digits: `1${up.join('').slice(0, -1)}`, shift: digits.length - keep + 1 }
  }
  up[at] = String(Number(up[at]) + 1)
  return { digits: up.join(''), shift: digits.length - keep }
}

const raise = (power) =>
  [...String(power)].map((sign) => (sign === '-' ? SUPER_MINUS : SUPERSCRIPTS[sign])).join('')

/**
 * A number as a figure between 1 and 10 times a power of ten. `style` is
 * 'caret' (1.5 × 10^7), 'raised' (1.5 × 10⁷) or 'e' (1.5e7); `significant`
 * rounds to that many digits (0 keeps them all); `engineering` makes the
 * power a multiple of three, with up to three digits before the point.
 */
export function toScientific(
  { negative, digits, exponent },
  { style = 'caret', significant = 0, engineering = false } = {},
) {
  if (/^0+$/.test(digits)) return '0'
  let figures = digits
  let power = exponent
  // A whole number's closing zeros say nothing about how exact it is.
  if (exponent >= 0) {
    const bare = figures.replace(/0+$/, '')
    power += figures.length - bare.length
    figures = bare
  }
  if (significant > 0) {
    const rounded = roundDigits(figures, significant)
    figures = rounded.digits
    power += rounded.shift
  }
  // The power of ten of the first digit.
  let lead = power + figures.length - 1
  let before = 1
  if (engineering) {
    before = (((lead % 3) + 3) % 3) + 1
    lead -= before - 1
    figures = figures.padEnd(before, '0')
  }
  const rest = figures.slice(before)
  const figure = `${negative ? '-' : ''}${figures.slice(0, before)}${rest ? `.${rest}` : ''}`
  if (style === 'e') return `${figure}e${lead}`
  return `${figure} \u{d7} 10${style === 'raised' ? raise(lead) : `^${lead}`}`
}

/** A number written out in full: "602200000000000000000000" or "0.00012". With `separators`, commas between thousands. */
export function toPlain({ negative, digits, exponent }, { separators = false } = {}) {
  let whole = '0'
  let fraction = ''
  if (exponent >= 0) {
    whole = /^0+$/.test(digits) ? '0' : digits + '0'.repeat(exponent)
  } else if (digits.length > -exponent) {
    whole = digits.slice(0, exponent)
    fraction = digits.slice(exponent)
  } else {
    fraction = digits.padStart(-exponent, '0')
  }
  if (separators) whole = whole.replace(/\B(?=(\d{3})+$)/g, ',')
  const zero = /^0*$/.test(whole.replaceAll(',', '') + fraction)
  return `${negative && !zero ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`
}
