// Checking an IBAN: its country, its length, the format of its account part
// and its check digits.
import { ibanCheckDigits } from './account-numbers.js'
import { IBAN_COUNTRIES } from './iban-countries.js'

const KINDS = {
  n: { pattern: '\\d', one: 'digit', many: 'digits' },
  a: { pattern: '[A-Z]', one: 'letter', many: 'letters' },
  c: { pattern: '[A-Z0-9]', one: 'letter or digit', many: 'letters or digits' },
}

/** The parts of a format such as "4a6n8n" as [{ count, kind }], with neighbours of one kind joined. */
function formatParts(format) {
  const parts = []
  for (const [, count, kind] of format.matchAll(/(\d+)([nac])/g)) {
    const last = parts.at(-1)
    if (last?.kind === kind) last.count += Number(count)
    else parts.push({ count: Number(count), kind })
  }
  return parts
}

/** A format in words: "4 letters, then 14 digits". */
export const describeFormat = (format) =>
  formatParts(format)
    .map(({ count, kind }) => `${count} ${count === 1 ? KINDS[kind].one : KINDS[kind].many}`)
    .join(', then ')

const lengthOf = (format) => formatParts(format).reduce((sum, { count }) => sum + count, 0)
const fits = (bban, format) =>
  new RegExp(
    `^${formatParts(format)
      .map(({ count, kind }) => `${KINDS[kind].pattern}{${count}}`)
      .join('')}$`,
  ).test(bban)

/** An IBAN in groups of four, as it is printed. */
export const formatIban = (iban) => iban.replace(/(.{4})(?=.)/g, '$1 ')

/**
 * Checks one IBAN, written with or without spaces. Gives { valid, problem }
 * and, when it is shaped like an IBAN at all, { iban, code, country,
 * checkDigits, bban }; `country` is null for a country code that is not in
 * the registry. `problem` says what is wrong, the first thing only.
 */
export function checkIban(text) {
  const iban = text
    .trim()
    .replace(/^IBAN\b[\s:]*/i, '')
    .replace(/[\s.-]/g, '')
    .toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) {
    return {
      valid: false,
      problem:
        'this is not written as an IBAN, which starts with two letters for the country and two check digits, followed by letters and digits only',
    }
  }
  const [code, checkDigits, bban] = [iban.slice(0, 2), iban.slice(2, 4), iban.slice(4)]
  const entry = IBAN_COUNTRIES[code]
  const facts = { iban, code, country: entry?.[0] ?? null, checkDigits, bban }
  const wrong = (problem) => ({ ...facts, valid: false, problem })
  if (!entry) return wrong(`${code} is not the code of a country that uses IBANs`)
  const [country, format] = entry
  const length = lengthOf(format) + 4
  if (iban.length !== length) {
    return wrong(`${country} IBANs have ${length} characters, and this has ${iban.length}`)
  }
  if (!fits(bban, format)) {
    return wrong(`after the first four characters, ${country} IBANs have ${describeFormat(format)}`)
  }
  const expected = ibanCheckDigits(code, bban)
  if (checkDigits !== expected) {
    return wrong(
      `the check digits do not fit the rest. For this account they would be ${expected}, so a character is mistyped or two have changed places`,
    )
  }
  return { ...facts, valid: true, problem: null }
}
