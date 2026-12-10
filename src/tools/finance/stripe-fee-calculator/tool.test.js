import { describe, expect, it } from 'vitest'
import { STRIPE } from '#lib/money/fees.js'
import meta from './meta.js'
import { calculate, inputs } from './tool.js'

const input = (id) => inputs.find((one) => one.id === id)

describe('Stripe fee calculator', () => {
  it('names on the page the date the fee tables carry', () => {
    expect(meta.notice).toContain(`checked in ${STRIPE.checked}`)
  })

  it('offers every fee of every country', () => {
    for (const country of STRIPE.countries) {
      const choices = input(country.id).data
      expect(choices.map((choice) => choice.value)).toEqual(country.fees.map((fee) => fee.id))
      for (const { id } of country.fees) {
        const result = calculate({ amount: 100, country: country.id, [country.id]: id })
        expect(result.fee + result.net).toBeCloseTo(100, 9)
      }
    }
  })

  it('shows the payments of the chosen country only', () => {
    expect(input('us').show({ country: 'us' })).toBe(true)
    expect(input('uk').show({ country: 'us' })).toBe(false)
    expect(input('euro').show({ country: 'own' })).toBe(false)
    expect(input('percent').show({ country: 'own' })).toBe(true)
    expect(input('fixed').show({ country: 'uk' })).toBe(false)
  })

  it('asks about the currency for cards only', () => {
    const { show } = input('converted')
    expect(show({ country: 'us', us: 'card' })).toBe(true)
    expect(show({ country: 'us', us: 'debit' })).toBe(false)
    expect(show({ country: 'own' })).toBe(false)
  })

  it('says in the label what the conversion adds in each country', () => {
    const { label } = input('converted')
    const [us, uk, euro] = STRIPE.countries
    expect(label).toContain(`+${us.conversion}% in the United States`)
    expect(uk.conversion).toBe(euro.conversion)
    expect(label).toContain(`+${uk.conversion}% in Europe`)
  })
})
