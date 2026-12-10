// Numbers spelled out in English: cardinals, ordinals and amounts of money.
import { COMMA_RULE, commasFit } from '#lib/math/grouping.js'
import { ToolError } from '#toolkit/tool-error.js'

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
]
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
// The short scale, in which a billion is a thousand millions.
const SCALES = [
  '',
  'thousand',
  'million',
  'billion',
  'trillion',
  'quadrillion',
  'quintillion',
  'sextillion',
  'septillion',
  'octillion',
  'nonillion',
  'decillion',
  'undecillion',
  'duodecillion',
  'tredecillion',
  'quattuordecillion',
  'quindecillion',
  'sexdecillion',
  'septendecillion',
  'octodecillion',
  'novemdecillion',
  'vigintillion',
]
export const MOST_DIGITS = SCALES.length * 3

/** 1 to 999 in words; with `and`, the British "one hundred and five". */
function underThousand(number, and) {
  const hundreds = Math.floor(number / 100)
  const rest = number % 100
  const parts = []
  if (hundreds > 0) parts.push(`${ONES[hundreds]} hundred`)
  if (rest > 0) {
    if (hundreds > 0 && and) parts.push('and')
    const ones = rest % 10
    parts.push(
      rest < 20 ? ONES[rest] : TENS[Math.floor(rest / 10)] + (ones > 0 ? `-${ONES[ones]}` : ''),
    )
  }
  return parts.join(' ')
}

/** A whole number, given as a string of digits of any length up to MOST_DIGITS, in words. */
export function wholeWords(digits, { and = false } = {}) {
  const clean = digits.replace(/^0+(?=\d)/, '')
  if (clean.length > MOST_DIGITS) {
    throw new ToolError(
      `That number has ${clean.length} digits. The names of numbers go up to ${MOST_DIGITS} digits (vigintillions).`,
    )
  }
  if (clean === '0') return 'zero'
  const parts = []
  // Groups of three digits, the largest first.
  for (let start = clean.length % 3 || 3, from = 0; from < clean.length; from = start, start += 3) {
    const group = Number(clean.slice(from, start))
    const scale = SCALES[(clean.length - start) / 3]
    if (group === 0) continue
    // British English also says "one thousand and five".
    const lead = and && scale === '' && group < 100 && parts.length > 0 ? 'and ' : ''
    parts.push(lead + underThousand(group, and) + (scale ? ` ${scale}` : ''))
  }
  return parts.join(' ')
}

const ORDINALS = {
  one: 'first',
  two: 'second',
  three: 'third',
  five: 'fifth',
  eight: 'eighth',
  nine: 'ninth',
  twelve: 'twelfth',
}

/** "twenty-one" → "twenty-first": the last word of a number in words becomes its ordinal. */
export function ordinalWords(words) {
  const cut = Math.max(words.lastIndexOf(' '), words.lastIndexOf('-')) + 1
  const last = words.slice(cut)
  const ordinal = ORDINALS[last] ?? (last.endsWith('y') ? `${last.slice(0, -1)}ieth` : `${last}th`)
  return words.slice(0, cut) + ordinal
}

/**
 * A number written in digits, in parts: "-1,234.50" is `{ negative: true,
 * whole: '1234', fraction: '50' }`. Commas between thousands, and spaces,
 * underscores and apostrophes between the digits, are separators.
 */
export function readDigits(text) {
  if (!commasFit(text)) throw new ToolError(`\u{201c}${text.trim()}\u{201d}: ${COMMA_RULE}`)
  const clean = text.trim().replace(/[,\s_'\u{2019}]/gu, '')
  const parts = /^([+\u{2212}-]?)(\d*)(?:\.(\d*))?$/u.exec(clean)
  if (!parts || (parts[2] === '' && !parts[3])) {
    throw new ToolError(
      `\u{201c}${text.trim()}\u{201d} is not a number in digits. Write it as 1234, 1,234.56 or -0.5.`,
    )
  }
  return {
    negative: parts[1] !== '' && parts[1] !== '+',
    whole: parts[2].replace(/^0+(?=\d)/, '') || '0',
    fraction: parts[3] ?? '',
  }
}

/** A number in words: "minus twelve point five". With `ordinal`, "twelfth"; whole numbers only. */
export function numberWords(text, { and = false, ordinal = false } = {}) {
  const { negative, whole, fraction } = readDigits(text)
  let words = wholeWords(whole, { and })
  if (ordinal) {
    if (fraction !== '' || negative) {
      throw new ToolError(
        `\u{201c}${text.trim()}\u{201d} has no ordinal form: only whole numbers from 0 up have one.`,
      )
    }
    return ordinalWords(words)
  }
  // The digits after the point are read one by one.
  if (fraction !== '') words += ` point ${[...fraction].map((digit) => ONES[digit]).join(' ')}`
  const zero = /^0+$/.test(whole + fraction)
  return negative && !zero ? `minus ${words}` : words
}

const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1)

/** Words in `lower`, `sentence`, `upper` or `title` case. In a title, "and" stays small. */
export function letterCase(words, style) {
  if (style === 'upper') return words.toUpperCase()
  if (style === 'sentence') return capital(words)
  if (style === 'title') {
    return words.replace(/[a-z]+/g, (word) => (word === 'and' ? word : capital(word)))
  }
  return words
}

// The choices the tools that spell numbers share.
export const LETTERS_FIELD = {
  id: 'letters',
  type: 'select',
  label: 'Letters',
  data: [
    { value: 'lower', label: 'lower case' },
    { value: 'sentence', label: 'Sentence case' },
    { value: 'title', label: 'Title Case' },
    { value: 'upper', label: 'UPPER CASE' },
  ],
  default: 'lower',
}

export const AND_FIELD = {
  id: 'and',
  type: 'switch',
  label: 'British \u{201c}and\u{201d} (one hundred and one)',
  default: false,
}

// The singular and plural of each currency's unit, and of its hundredth.
export const CURRENCIES = {
  dollar: ['dollar', 'dollars', 'cent', 'cents'],
  euro: ['euro', 'euros', 'cent', 'cents'],
  pound: ['pound', 'pounds', 'penny', 'pence'],
  rupee: ['rupee', 'rupees', 'paisa', 'paise'],
  peso: ['peso', 'pesos', 'centavo', 'centavos'],
  franc: ['franc', 'francs', 'centime', 'centimes'],
}

/**
 * An amount of money in words, as on a check. `currency` is a key of
 * CURRENCIES or 'none'; `cents` is 'fraction' ("and 56/100 dollars") or
 * 'words' ("dollars and fifty-six cents"); `only` closes the line.
 */
export function amountWords(
  text,
  { currency = 'dollar', cents = 'fraction', and = false, only = false } = {},
) {
  // A currency sign or code before or after the number is not part of it.
  const bare = text.trim().replace(/^[^\d.+\u{2212}-]+|[^\d.]+$/gu, '')
  const { negative, whole, fraction } = readDigits(bare === '' ? text : bare)
  if (negative) throw new ToolError('An amount on a check cannot be negative.')
  if (fraction.length > 2) {
    throw new ToolError(
      `\u{201c}${text.trim()}\u{201d} has more than two decimals. An amount has hundredths at most.`,
    )
  }
  const hundredths = fraction.padEnd(2, '0')
  const names = CURRENCIES[currency]
  const main = wholeWords(whole, { and })
  const one = (digits, [single, many]) => (Number(digits) === 1 ? single : many)
  let words
  if (cents === 'fraction') {
    words = `${main} and ${hundredths}/100${names ? ` ${names[1]}` : ''}`
  } else {
    const small = names ? names.slice(2) : ['hundredth', 'hundredths']
    const minor = `${wholeWords(hundredths, { and })} ${one(hundredths, small)}`
    const major = names ? `${main} ${one(whole, names)}` : main
    if (hundredths === '00') words = major
    else if (whole === '0' && names) words = minor
    else words = `${major} and ${minor}`
  }
  return only ? `${words} only` : words
}
