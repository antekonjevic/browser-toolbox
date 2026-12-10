import { describe, expect, it } from 'vitest'
import { ibanChecks, luhnValid } from './account-numbers.js'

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
