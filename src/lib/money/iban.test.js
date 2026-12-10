import { describe, expect, it } from 'vitest'
import { ibanCheckDigits } from './account-numbers.js'
import { IBAN_COUNTRIES, IBAN_RELEASE } from './iban-countries.js'
import { checkIban, describeFormat, formatIban } from './iban.js'

// One example for a spread of countries, from the registry.
const EXAMPLES = [
  'AD1200012030200359100100',
  'AT611904300234573201',
  'BE68539007547034',
  'BR1800360305000010009795493C1',
  'CH9300762011623852957',
  'DE89370400440532013000',
  'ES9121000418450200051332',
  'FR1420041010050500013M02606',
  'GB29NWBK60161331926819',
  'HR1210010051863000160',
  'IT60X0542811101000000123456',
  'MT84MALT011000012345MTLCAST001S',
  'MU17BOMM0101101030300200000MUR',
  'NL91ABNA0417164300',
  'NO9386011117947',
  'PL61109010140000071219812874',
  'SE4550000000058398257466',
  'TR330006100519786457841326',
]

describe('checkIban', () => {
  it('accepts example IBANs of many countries', () => {
    for (const iban of EXAMPLES) {
      const result = checkIban(iban)
      expect(result.valid, iban).toBe(true)
      expect(result.problem).toBeNull()
      expect(result.country).toBe(IBAN_COUNTRIES[iban.slice(0, 2)][0])
    }
  })

  it('reads an IBAN written in groups, in small letters or after the word IBAN', () => {
    expect(checkIban(' gb82 west 1234 5698 7654 32 ')).toEqual({
      iban: 'GB82WEST12345698765432',
      code: 'GB',
      country: 'United Kingdom',
      checkDigits: '82',
      bban: 'WEST12345698765432',
      valid: true,
      problem: null,
    })
    expect(checkIban('IBAN: DE89-3704-0044-0532-0130-00').valid).toBe(true)
    expect(checkIban('IBAN NL91.ABNA.0417.1643.00').valid).toBe(true)
  })

  it('names the first thing that is wrong', () => {
    expect(checkIban('hello')).toEqual({
      valid: false,
      problem: expect.stringContaining('not written as an IBAN'),
    })
    expect(checkIban('').valid).toBe(false)
    expect(checkIban('GB82 WEST 1234 5698 7654 3€').problem).toMatch(/not written as an IBAN/)
    expect(checkIban('US12345678901234').problem).toBe(
      'US is not the code of a country that uses IBANs',
    )
    expect(checkIban('US12345678901234').country).toBeNull()
    expect(checkIban('DE8937040044053201300').problem).toBe(
      'Germany IBANs have 22 characters, and this has 21',
    )
    expect(checkIban('GB82123412345698765432').problem).toBe(
      'after the first four characters, United Kingdom IBANs have 4 letters, then 14 digits',
    )
    expect(checkIban('GB82WEST12345698765433').problem).toMatch(
      /check digits do not fit the rest\. For this account they would be 55/,
    )
    // 99 leaves the same rest as 02, but check digits go from 02 to 98.
    expect(checkIban('GB99WEST12345698765432').problem).toMatch(/they would be 82/)
  })

  it('finds every changed character and every two neighbours that changed places', () => {
    const iban = 'GB82WEST12345698765432'
    for (let i = 4; i < iban.length; i++) {
      const changed = iban.slice(0, i) + (iban[i] === '7' ? '8' : '7') + iban.slice(i + 1)
      expect(checkIban(changed).valid, changed).toBe(false)
      const swapped = iban.slice(0, i - 1) + iban[i] + iban[i - 1] + iban.slice(i + 1)
      if (swapped !== iban) expect(checkIban(swapped).valid, swapped).toBe(false)
    }
  })
})

describe('the country table', () => {
  it('has a name and a format of 11 to 30 characters for every country', () => {
    expect(IBAN_RELEASE).toBe(101)
    expect(Object.keys(IBAN_COUNTRIES)).toHaveLength(89)
    for (const [code, [name, format]] of Object.entries(IBAN_COUNTRIES)) {
      expect(code).toMatch(/^[A-Z]{2}$/)
      expect(name.length).toBeGreaterThan(3)
      expect(format).toMatch(/^(\d+[nac])+$/)
      // An IBAN made for the format is accepted.
      const bban = format.replace(/(\d+)([nac])/g, (_, count, kind) =>
        (kind === 'n' ? '7' : 'K').repeat(Number(count)),
      )
      expect(bban.length).toBeGreaterThanOrEqual(11)
      expect(bban.length).toBeLessThanOrEqual(30)
      expect(checkIban(`${code}${ibanCheckDigits(code, bban)}${bban}`).valid, code).toBe(true)
    }
  })
})

describe('describeFormat and formatIban', () => {
  it('says a format in words, with neighbours of one kind joined', () => {
    expect(describeFormat('4a6n8n')).toBe('4 letters, then 14 digits')
    expect(describeFormat('1a5n5n12c')).toBe('1 letter, then 10 digits, then 12 letters or digits')
    expect(describeFormat('8n10n')).toBe('18 digits')
    expect(describeFormat('1n1c')).toBe('1 digit, then 1 letter or digit')
  })

  it('writes an IBAN in groups of four', () => {
    expect(formatIban('GB82WEST12345698765432')).toBe('GB82 WEST 1234 5698 7654 32')
    expect(formatIban('NO9386011117947')).toBe('NO93 8601 1117 947')
    expect(formatIban('BE68539007547034')).toBe('BE68 5390 0754 7034')
  })
})
