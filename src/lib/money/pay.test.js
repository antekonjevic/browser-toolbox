import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { WORKING_TIME, payPeriods } from './pay.js'

const full = { hours: 40, weeks: 52, days: 5 }

describe('payPeriods', () => {
  it('turns a week of pay into every period', () => {
    expect(payPeriods(1000, full)).toEqual({
      hour: 25,
      day: 200,
      week: 1000,
      twoWeeks: 2000,
      month: 4333.33,
      year: 52000,
      hoursYear: 2080,
    })
  })

  it('follows a shorter week and a shorter year', () => {
    const pay = payPeriods(600, { hours: 24, weeks: 46, days: 3 })
    expect(pay.hour).toBe(25)
    expect(pay.day).toBe(200)
    expect(pay.year).toBe(27600)
    expect(pay.month).toBe(2300)
    expect(pay.hoursYear).toBe(1104)
  })

  it.each([
    [{ ...full, hours: 0 }, 'The hours a week must be above 0.'],
    [{ ...full, weeks: 0 }, 'The paid weeks a year must be above 0.'],
    [{ ...full, days: 0 }, 'The days a week must be above 0.'],
  ])('refuses %o', (time, message) => {
    expect(() => payPeriods(1000, time)).toThrow(ToolError)
    expect(() => payPeriods(1000, time)).toThrow(message)
  })

  it('refuses pay too large to count', () => {
    expect(() => payPeriods(1e308, full)).toThrow('too large')
  })

  it('brings the three fields about the working time', () => {
    expect(WORKING_TIME.map((field) => [field.id, field.default])).toEqual([
      ['hours', 40],
      ['weeks', 52],
      ['days', 5],
    ])
  })
})
