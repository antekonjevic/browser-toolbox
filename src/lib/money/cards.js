// Payment card numbers: which network a number belongs to by its first
// digits, the lengths that network uses, and the Luhn check.
import { luhnCheckDigit, luhnValid } from './account-numbers.js'

// The day the ranges below were compared with the published ones.
export const CARDS_CHECKED = '2026-12-10'

const from = (least, most) => Array.from({ length: most - least + 1 }, (_, i) => least + i)

// Each network with the first digits of its numbers (one prefix, or a range
// of prefixes of one length) and the lengths it uses. Where two fit, the
// longer prefix decides.
export const NETWORKS = [
  { name: 'American Express', ranges: ['34', '37'], lengths: [15] },
  { name: 'Visa', ranges: ['4'], lengths: [13, 16, 19] },
  { name: 'Mastercard', ranges: ['51-55', '2221-2720'], lengths: [16] },
  { name: 'Discover', ranges: ['6011', '644-649', '65'], lengths: from(16, 19) },
  { name: 'Diners Club', ranges: ['30', '36', '38', '39'], lengths: from(14, 19) },
  { name: 'JCB', ranges: ['3528-3589'], lengths: from(16, 19) },
  { name: 'UnionPay', ranges: ['62'], lengths: from(16, 19) },
  {
    name: 'Maestro',
    ranges: ['5018', '5020', '5038', '5893', '6304', '6759', '6761-6763'],
    lengths: from(12, 19),
  },
  { name: 'Mir', ranges: ['2200-2204'], lengths: from(16, 19) },
]

/** How many first digits of a number a range of prefixes covers: its length, or 0 when it does not fit. */
function covers(range, digits) {
  const [least, most = least] = range.split('-')
  const start = digits.slice(0, least.length)
  return start.length === least.length && start >= least && start <= most ? least.length : 0
}

/** The network a card number belongs to by its first digits, or null. */
export function networkOf(digits) {
  let best = null
  let longest = 0
  for (const network of NETWORKS) {
    const length = Math.max(...network.ranges.map((range) => covers(range, digits)))
    if (length > longest) [best, longest] = [network, length]
  }
  return best
}

/** A card number in the groups it is printed in: 4-6-5 for 15 digits, 4-6-4 for 14, else fours. */
export function formatCard(digits) {
  const groups = { 15: [4, 6, 5], 14: [4, 6, 4] }[digits.length]
  if (!groups) return digits.replace(/(.{4})(?=.)/g, '$1 ')
  const [first, second] = groups
  return `${digits.slice(0, first)} ${digits.slice(first, first + second)} ${digits.slice(first + second)}`
}

/** Lengths in words: "15", "16 to 19", "13, 16 or 19". */
function lengthList(lengths) {
  if (lengths.length === 1) return String(lengths[0])
  if (lengths.at(-1) - lengths[0] === lengths.length - 1)
    return `${lengths[0]} to ${lengths.at(-1)}`
  return `${lengths.slice(0, -1).join(', ')} or ${lengths.at(-1)}`
}

/**
 * Checks one card number, written with or without spaces or dashes. Gives
 * { valid, problem } and, when it is digits at all, { digits, network }
 * (a name or null). `valid` means the number is well formed: it passes the
 * Luhn check and has a length its network uses. `problem` says what is
 * wrong, the first thing only.
 */
export function checkCard(text) {
  const digits = text.trim().replace(/[\s-]/g, '')
  if (!/^\d+$/.test(digits)) {
    return {
      valid: false,
      problem: 'a card number has digits only, with spaces or dashes between them at most',
    }
  }
  const network = networkOf(digits)
  const facts = { digits, network: network?.name ?? null }
  const wrong = (problem) => ({ ...facts, valid: false, problem })
  if (digits.length < 12 || digits.length > 19) {
    return wrong(`a card number has 12 to 19 digits, and this has ${digits.length}`)
  }
  if (network && !network.lengths.includes(digits.length)) {
    return wrong(
      `${network.name} numbers have ${lengthList(network.lengths)} digits, and this has ${digits.length}`,
    )
  }
  if (!luhnValid(digits)) {
    return wrong(
      `it fails the Luhn check. After these first ${digits.length - 1} digits the last one would be ${luhnCheckDigit(digits.slice(0, -1))}, so a digit is mistyped or two have changed places`,
    )
  }
  return { ...facts, valid: true, problem: null }
}
