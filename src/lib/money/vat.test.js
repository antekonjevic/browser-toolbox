import { describe, expect, it } from 'vitest'
import { checkVat, VAT_COUNTRIES } from './vat.js'
import { FAILING, PASSING } from './vat.fixtures.js'

describe('checkVat', () => {
  it.each(Object.keys(VAT_COUNTRIES).filter((code) => code !== 'XI'))(
    'tells right numbers of %s from wrong ones',
    (code) => {
      for (const number of PASSING[code].split(' ')) {
        expect(checkVat(`${code}${number}`), `${code}${number}`).toMatchObject({
          valid: true,
          problem: null,
          code,
        })
      }
      for (const number of FAILING[code].split(' ')) {
        expect(checkVat(`${code}${number}`).valid, `${code}${number}`).toBe(false)
      }
    },
  )

  it('follows the second rule where a check comes out as ten or nought', () => {
    for (const number of ['BG101948074', 'BG102304429', 'CZ11655071', 'CZ12051021']) {
      expect(checkVat(number).valid, number).toBe(true)
    }
  })

  it('gives the country and the number written out', () => {
    expect(checkVat(' de 136.695.976 ')).toEqual({
      valid: true,
      problem: null,
      code: 'DE',
      country: 'Germany',
      number: 'DE136695976',
    })
  })

  it('says what a number of the country looks like', () => {
    expect(checkVat('DE13669597')).toEqual({
      valid: false,
      problem: 'after DE, a VAT number of Germany has 9 digits, the first not 0',
      code: 'DE',
      country: 'Germany',
      number: 'DE13669597',
    })
    expect(checkVat('ATX12345678').problem).toBe(
      'after AT, a VAT number of Austria has U and 8 digits',
    )
  })

  it('says when the check fails', () => {
    expect(checkVat('DE136695977')).toMatchObject({
      valid: false,
      problem:
        'the number does not pass the check its digits carry, so a character is mistyped or two have changed places',
      number: 'DE136695977',
    })
  })

  it('needs a country', () => {
    expect(checkVat('US123456789')).toEqual({
      valid: false,
      problem: 'US is not the code of a country of the European Union or of the United Kingdom',
    })
    expect(checkVat('136695976')).toEqual({
      valid: false,
      problem:
        'a VAT number starts with the two letters of its country, such as DE; without them, choose the country above',
    })
    expect(checkVat('').valid).toBe(false)
  })

  it('takes the country from the choice when the number has none', () => {
    expect(checkVat('136695976', 'DE')).toMatchObject({ valid: true, number: 'DE136695976' })
    expect(checkVat('DE136695976', 'DE')).toMatchObject({ valid: true, number: 'DE136695976' })
    expect(checkVat('FR136695976', 'DE')).toMatchObject({ valid: false, code: 'DE' })
  })

  it('reads Greece as EL or GR, with eight digits or nine', () => {
    expect(checkVat('GR094259216')).toMatchObject({
      valid: true,
      code: 'EL',
      number: 'EL094259216',
    })
    expect(checkVat('EL94259216')).toMatchObject({ valid: true, number: 'EL094259216' })
    expect(checkVat('94259216', 'EL')).toMatchObject({ valid: true, number: 'EL094259216' })
  })

  it('reads the older ways Belgium wrote its numbers', () => {
    expect(checkVat('BE 0428.759.497')).toMatchObject({ valid: true, number: 'BE0428759497' })
    expect(checkVat('BE428759497')).toMatchObject({ valid: true, number: 'BE0428759497' })
    expect(checkVat('BE(0)428759497')).toMatchObject({ valid: true, number: 'BE0428759497' })
    expect(checkVat('BE0000000000').valid).toBe(false)
  })

  it('gives Northern Ireland the numbers of the United Kingdom', () => {
    expect(checkVat('XI980780684')).toMatchObject({ valid: true, country: 'Northern Ireland' })
    expect(checkVat('GB980780684')).toMatchObject({ valid: true, country: 'United Kingdom' })
    expect(checkVat('GBGD001').valid).toBe(true)
    expect(checkVat('GBHA500').valid).toBe(true)
    expect(checkVat('GBGD500').valid).toBe(false)
    expect(checkVat('GBHA499').valid).toBe(false)
  })
})
