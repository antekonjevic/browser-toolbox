import { describe, expect, it } from 'vitest'
import { ibanCheckDigits, ibanChecks, luhnCheckDigit, luhnValid } from './account-numbers.js'

describe('luhnValid', () => {
  it('accepts the test numbers the card networks publish', () => {
    for (const number of [
      '4111111111111111',
      '4012888888881881',
      '5555555555554444',
      '2223003122003222',
      '378282246310005',
      '6011111111111117',
      '3530111333300000',
      '30569309025904',
      '4222222222222',
      '79927398713',
    ]) {
      expect(luhnValid(number), number).toBe(true)
    }
  })

  it('refuses a number with one digit changed or two swapped', () => {
    expect(luhnValid('4111111111111112')).toBe(false)
    expect(luhnValid('4111111111111121')).toBe(false)
    expect(luhnValid('79927398710')).toBe(false)
    expect(luhnValid('5555555555554445')).toBe(false)
    expect(luhnValid('')).toBe(false)
  })
})

describe('ibanChecks', () => {
  it('accepts the example IBANs of the registry', () => {
    for (const iban of [
      'DE89370400440532013000',
      'GB82WEST12345698765432',
      'FR1420041010050500013M02606',
      'NL91ABNA0417164300',
      'HR1210010051863000160',
      'NO9386011117947',
      'MT84MALT011000012345MTLCAST001S',
      'CH9300762011623852957',
      'BE68539007547034',
    ]) {
      expect(ibanChecks(iban), iban).toBe(true)
    }
  })

  it('refuses wrong check digits and what is not written as an IBAN', () => {
    expect(ibanChecks('DE89370400440532013001')).toBe(false)
    expect(ibanChecks('GB82WEST12345698765423')).toBe(false)
    expect(ibanChecks('DE00370400440532013000')).toBe(false)
    expect(ibanChecks('de89370400440532013000')).toBe(false)
    expect(ibanChecks('DE89 3704 0044 0532 0130 00')).toBe(false)
    expect(ibanChecks('DE8937040044')).toBe(false)
    expect(ibanChecks('')).toBe(false)
  })
})

describe('the check digits themselves', () => {
  it('works out the two check digits of an IBAN', () => {
    expect(ibanCheckDigits('GB', 'WEST12345698765432')).toBe('82')
    expect(ibanCheckDigits('DE', '370400440532013000')).toBe('89')
    expect(ibanCheckDigits('NO', '86011117947')).toBe('93')
    // A single digit gets a zero in front.
    expect(ibanCheckDigits('SI', '263300012039086')).toBe('56')
    expect(ibanCheckDigits('TL', '0080012345678910157')).toBe('38')
    expect(ibanCheckDigits('BA', '1290079401028494')).toBe('39')
    expect(ibanCheckDigits('ME', '505000012345678951')).toBe('25')
    expect(ibanCheckDigits('GB', '0'.repeat(14) + '1105')).toHaveLength(2)
  })

  it('works out the last digit of a card number', () => {
    expect(luhnCheckDigit('411111111111111')).toBe('1')
    expect(luhnCheckDigit('37828224631000')).toBe('5')
    expect(luhnCheckDigit('7992739871')).toBe('3')
    expect(luhnCheckDigit('')).toBe('0')
  })
})
