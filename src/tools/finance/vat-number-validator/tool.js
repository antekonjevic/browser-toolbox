import { checkVat, VAT_COUNTRIES } from '#lib/money/vat.js'
import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'VAT number, or several on a line each'
export const outputLabel = 'Result'

export const options = [
  {
    id: 'country',
    type: 'select',
    label: 'Country',
    data: [
      { value: 'auto', label: 'From the two letters in front' },
      ...Object.entries(VAT_COUNTRIES)
        .map(([code, { name }]) => ({ value: code, label: `${name} (${code})` }))
        .sort((a, b) => a.label.localeCompare(b.label, 'en')),
    ],
    default: 'auto',
  },
]

// What is echoed of a line whose country is not known.
const SHOWN = 40

function report(line, country) {
  const { valid, problem, code, country: name, number } = checkVat(line, country)
  if (!code) {
    const written = line.trim()
    return `${written.length > SHOWN ? `${written.slice(0, SHOWN)}…` : written}\nNot valid: ${problem}.`
  }
  return [
    number,
    valid ? 'Valid: the format and the check digits are right.' : `Not valid: ${problem}.`,
    `Country: ${name} (${code})`,
  ].join('\n')
}

export const run = (input, { country }) =>
  splitLines(input)
    .filter((line) => line.trim() !== '')
    .map((line) => report(line, country))
    .join('\n\n')

export const examples = [
  {
    input: 'DE136695976',
    output: 'DE136695976\nValid: the format and the check digits are right.\nCountry: Germany (DE)',
  },
  {
    input: 'ATU13585627\nBE 0428.759.497\nfr 40 303 265 045\nNL004495445B01',
    output:
      'ATU13585627\nValid: the format and the check digits are right.\nCountry: Austria (AT)\n\nBE0428759497\nValid: the format and the check digits are right.\nCountry: Belgium (BE)\n\nFR40303265045\nValid: the format and the check digits are right.\nCountry: France (FR)\n\nNL004495445B01\nValid: the format and the check digits are right.\nCountry: Netherlands (NL)',
  },
  {
    input: 'DE136695967',
    output:
      'DE136695967\nNot valid: the number does not pass the check its digits carry, so a character is mistyped or two have changed places.\nCountry: Germany (DE)',
  },
  {
    input: 'IE6433435F\nIE6433435',
    output:
      'IE6433435F\nValid: the format and the check digits are right.\nCountry: Ireland (IE)\n\nIE6433435\nNot valid: after IE, a VAT number of Ireland has 7 digits and 1 or 2 letters, or a digit, a letter, 5 digits and a letter.\nCountry: Ireland (IE)',
  },
  {
    input: '136695976\n811569869',
    options: { country: 'DE' },
    output:
      'DE136695976\nValid: the format and the check digits are right.\nCountry: Germany (DE)\n\nDE811569869\nValid: the format and the check digits are right.\nCountry: Germany (DE)',
  },
  {
    input: 'EL094259216\nGR94259216',
    output:
      'EL094259216\nValid: the format and the check digits are right.\nCountry: Greece (EL)\n\nEL094259216\nValid: the format and the check digits are right.\nCountry: Greece (EL)',
  },
  {
    input: 'XI 980 7806 84\nGBGD001',
    output:
      'XI980780684\nValid: the format and the check digits are right.\nCountry: Northern Ireland (XI)\n\nGBGD001\nValid: the format and the check digits are right.\nCountry: United Kingdom (GB)',
  },
  {
    input: 'CHE-116.281.710\n136695976',
    output:
      'CHE-116.281.710\nNot valid: CH is not the code of a country of the European Union or of the United Kingdom.\n\n136695976\nNot valid: a VAT number starts with the two letters of its country, such as DE; without them, choose the country above.',
  },
]
