import { checkIban, formatIban } from '#lib/money/iban.js'
import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'IBAN, or several on a line each'
export const outputLabel = 'Result'

// What is echoed of a line that is no IBAN at all.
const SHOWN = 40

function report(line) {
  const { valid, problem, iban, code, country, checkDigits, bban } = checkIban(line)
  if (!iban) {
    const written = line.trim()
    return `${written.length > SHOWN ? `${written.slice(0, SHOWN)}…` : written}\nNot valid: ${problem}.`
  }
  return [
    formatIban(iban),
    valid
      ? `Valid: the length, the format and the check digits are right.`
      : `Not valid: ${problem}.`,
    `Country: ${country ?? 'not known'} (${code})`,
    `Check digits: ${checkDigits}`,
    `Account part (BBAN): ${bban}`,
  ].join('\n')
}

export const run = (input) =>
  splitLines(input)
    .filter((line) => line.trim() !== '')
    .map(report)
    .join('\n\n')

export const examples = [
  {
    input: 'GB82 WEST 1234 5698 7654 32',
    output:
      'GB82 WEST 1234 5698 7654 32\nValid: the length, the format and the check digits are right.\nCountry: United Kingdom (GB)\nCheck digits: 82\nAccount part (BBAN): WEST12345698765432',
  },
  {
    input: 'DE89370400440532013000\nde89 3704 0044 0532 0130 01',
    output:
      'DE89 3704 0044 0532 0130 00\nValid: the length, the format and the check digits are right.\nCountry: Germany (DE)\nCheck digits: 89\nAccount part (BBAN): 370400440532013000\n\nDE89 3704 0044 0532 0130 01\nNot valid: the check digits do not fit the rest. For this account they would be 62, so a character is mistyped or two have changed places.\nCountry: Germany (DE)\nCheck digits: 89\nAccount part (BBAN): 370400440532013001',
  },
  {
    input: 'IBAN: MT84 MALT 0110 0001 2345 MTLC AST0 01S',
    output:
      'MT84 MALT 0110 0001 2345 MTLC AST0 01S\nValid: the length, the format and the check digits are right.\nCountry: Malta (MT)\nCheck digits: 84\nAccount part (BBAN): MALT011000012345MTLCAST001S',
  },
  {
    input: 'FR14 2004 1010 0505 0001 3M02 60',
    output:
      'FR14 2004 1010 0505 0001 3M02 60\nNot valid: France IBANs have 27 characters, and this has 26.\nCountry: France (FR)\nCheck digits: 14\nAccount part (BBAN): 20041010050500013M0260',
  },
  {
    input: 'GB82 1234 1234 5698 7654 32',
    output:
      'GB82 1234 1234 5698 7654 32\nNot valid: after the first four characters, United Kingdom IBANs have 4 letters, then 14 digits.\nCountry: United Kingdom (GB)\nCheck digits: 82\nAccount part (BBAN): 123412345698765432',
  },
  {
    input: 'US12 3456 7890 1234 5678',
    output:
      'US12 3456 7890 1234 5678\nNot valid: US is not the code of a country that uses IBANs.\nCountry: not known (US)\nCheck digits: 12\nAccount part (BBAN): 3456789012345678',
  },
  {
    input: 'my account number',
    output:
      'my account number\nNot valid: this is not written as an IBAN, which starts with two letters for the country and two check digits, followed by letters and digits only.',
  },
]
