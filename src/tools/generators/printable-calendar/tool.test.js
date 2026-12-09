import { describe, expect, it } from 'vitest'
import { build } from './tool.js'

const now = new Date('2026-07-15T12:00:00Z')
const calendar = (values) =>
  build(
    { view: 'month', weekStart: 'monday', month: 'current', year: null, paper: 'a4', ...values },
    null,
    now,
  )

describe('printable calendar', () => {
  it('holds twelve months for a year', () => {
    const year = calendar({ view: 'year', year: 2027, weekStart: 'sunday' })
    expect(year.months.map((month) => month.name).join(' ')).toMatch(
      /^January February .* December$/,
    )
    expect(year.months).toHaveLength(12)
    // 1 January 2027 is a Friday.
    expect(year.months[0].weeks[0]).toEqual([null, null, null, null, null, 1, 2])
    expect(year.weekdays[0].long).toBe('Sunday')
  })

  it('uses the current month of the year asked for', () => {
    expect(calendar({ year: 2030 }).title).toBe('July 2030')
    expect(calendar({ month: '12' }).title).toBe('December 2026')
    expect(calendar({ month: '12' }).months[0].weeks[0]).toEqual([null, 1, 2, 3, 4, 5, 6])
  })
})
