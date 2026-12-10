import { describe, expect, it } from 'vitest'
import { CARDS_CHECKED, NETWORKS, checkCard, formatCard, networkOf } from './cards.js'

// The test numbers the networks and payment services publish.
const TEST_NUMBERS = {
  4111111111111111: 'Visa',
  4012888888881881: 'Visa',
  4222222222222: 'Visa',
  5555555555554444: 'Mastercard',
  5105105105105100: 'Mastercard',
  2223003122003222: 'Mastercard',
  378282246310005: 'American Express',
  371449635398431: 'American Express',
  6011111111111117: 'Discover',
  6011000990139424: 'Discover',
  30569309025904: 'Diners Club',
  38520000023237: 'Diners Club',
  3530111333300000: 'JCB',
  3566002020360505: 'JCB',
  6200000000000005: 'UnionPay',
}

describe('networkOf', () => {
  it('tells the network by the first digits', () => {
    for (const [number, name] of Object.entries(TEST_NUMBERS)) {
      expect(networkOf(number)?.name, number).toBe(name)
    }
    const starts = {
      34: 'American Express',
      37: 'American Express',
      4: 'Visa',
      51: 'Mastercard',
      55: 'Mastercard',
      2221: 'Mastercard',
      2720: 'Mastercard',
      6011: 'Discover',
      644: 'Discover',
      649: 'Discover',
      65: 'Discover',
      30: 'Diners Club',
      36: 'Diners Club',
      39: 'Diners Club',
      3528: 'JCB',
      3589: 'JCB',
      62: 'UnionPay',
      5018: 'Maestro',
      6304: 'Maestro',
      6762: 'Maestro',
      2200: 'Mir',
      2204: 'Mir',
    }
    for (const [start, name] of Object.entries(starts)) {
      expect(networkOf(`${start}000000000000`)?.name, start).toBe(name)
    }
  })

  it('knows where a range ends, and gives nothing for other numbers', () => {
    for (const start of [
      '2220',
      '2721',
      '56',
      '50',
      '3527',
      '3590',
      '643',
      '2205',
      '9',
      '1',
      '35',
      '',
    ]) {
      expect(networkOf(`${start}`.padEnd(start.length, '0')), start).toBeNull()
    }
    // Too few digits to tell.
    expect(networkOf('222')).toBeNull()
    expect(networkOf('3')).toBeNull()
  })

  it('lists nine networks with their lengths, and the day they were checked', () => {
    expect(NETWORKS.map(({ name }) => name)).toEqual([
      'American Express',
      'Visa',
      'Mastercard',
      'Discover',
      'Diners Club',
      'JCB',
      'UnionPay',
      'Maestro',
      'Mir',
    ])
    expect(CARDS_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('checkCard', () => {
  it('accepts the published test numbers, written in any grouping', () => {
    for (const [number, name] of Object.entries(TEST_NUMBERS)) {
      expect(checkCard(number), number).toEqual({
        digits: number,
        network: name,
        valid: true,
        problem: null,
      })
    }
    expect(checkCard(' 4111-1111 1111-1111 ').valid).toBe(true)
  })

  it('accepts a number of no known network that passes the check', () => {
    expect(checkCard('9999999999999995')).toEqual({
      digits: '9999999999999995',
      network: null,
      valid: true,
      problem: null,
    })
  })

  it('names the first thing that is wrong', () => {
    expect(checkCard('card 4444')).toEqual({
      valid: false,
      problem: expect.stringContaining('digits only'),
    })
    expect(checkCard('').valid).toBe(false)
    expect(checkCard('4111 1111').problem).toBe('a card number has 12 to 19 digits, and this has 8')
    expect(checkCard('41111111111111111111').problem).toMatch(/and this has 20/)
    expect(checkCard('41111111111111').problem).toBe(
      'Visa numbers have 13, 16 or 19 digits, and this has 14',
    )
    expect(checkCard('3782822463100050').problem).toBe(
      'American Express numbers have 15 digits, and this has 16',
    )
    expect(checkCard('601111111111').problem).toBe(
      'Discover numbers have 16 to 19 digits, and this has 12',
    )
    expect(checkCard('5555555555554445').problem).toBe(
      'it fails the Luhn check. After these first 15 digits the last one would be 4, so a digit is mistyped or two have changed places',
    )
    expect(checkCard('9999999999999999').network).toBeNull()
    expect(checkCard('9999999999999999').valid).toBe(false)
  })
})

describe('formatCard', () => {
  it('writes a number in the groups it is printed in', () => {
    expect(formatCard('4111111111111111')).toBe('4111 1111 1111 1111')
    expect(formatCard('378282246310005')).toBe('3782 822463 10005')
    expect(formatCard('30569309025904')).toBe('3056 930902 5904')
    expect(formatCard('4222222222222')).toBe('4222 2222 2222 2')
    expect(formatCard('6200000000000000005')).toBe('6200 0000 0000 0000 005')
  })
})
