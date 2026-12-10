import { describe, expect, it } from 'vitest'
import { PAYPAL } from '#lib/money/fees.js'
import meta from './meta.js'
import { calculate, inputs } from './tool.js'

describe('PayPal fee calculator', () => {
  it('names on the page the dates the fee table carries', () => {
    expect(meta.notice).toContain(`published on ${PAYPAL.published}`)
    expect(meta.notice).toContain(`checked in ${PAYPAL.checked}`)
  })

  it('offers every fee of the table, and a rate of your own', () => {
    const choices = inputs.find((input) => input.id === 'kind').data
    expect(choices.map((choice) => choice.value)).toEqual([
      ...PAYPAL.fees.map((fee) => fee.id),
      'own',
    ])
    for (const { id } of PAYPAL.fees) {
      const result = calculate({ amount: 100, kind: id, abroad: false })
      expect(result.fee + result.net).toBeCloseTo(100, 9)
    }
  })

  it('asks about another country only for the fees of the table', () => {
    const show = (id, values) => inputs.find((input) => input.id === id).show(values)
    expect(show('abroad', { kind: 'checkout' })).toBe(true)
    expect(show('abroad', { kind: 'own' })).toBe(false)
    expect(show('percent', { kind: 'own' })).toBe(true)
    expect(show('fixed', { kind: 'card' })).toBe(false)
  })
})
