import { describe, expect, it } from 'vitest'
import { CLOCK_FIELD, DEFAULT_PLACES, clocks } from './tool.js'

const AT = Date.parse('2026-01-31T13:30:05Z')

describe('world clock', () => {
  it('shows the computer’s own time first, then each place', () => {
    const { rows, unknown } = clocks(DEFAULT_PLACES, AT)
    expect(unknown).toEqual([])
    expect(rows).toEqual([
      {
        place: 'UTC',
        own: true,
        time: '13:30:05',
        date: 'Sat 31 Jan 2026',
        offset: 'UTC',
        gap: 'your time',
      },
      {
        place: 'New York',
        own: false,
        time: '08:30:05',
        date: 'Sat 31 Jan 2026',
        offset: 'UTC-5',
        gap: '5 hours behind',
      },
      {
        place: 'London',
        own: false,
        time: '13:30:05',
        date: 'Sat 31 Jan 2026',
        offset: 'UTC',
        gap: 'the same time',
      },
      {
        place: 'Tokyo',
        own: false,
        time: '22:30:05',
        date: 'Sat 31 Jan 2026',
        offset: 'UTC+9',
        gap: '9 hours ahead',
      },
      {
        place: 'Sydney',
        own: false,
        time: '00:30:05',
        date: 'Sun 1 Feb 2026',
        offset: 'UTC+11',
        gap: '11 hours ahead',
      },
    ])
  })

  it('writes 12-hour times with their seconds', () => {
    const { rows } = clocks('Tokyo\r\nUTC-3:30', AT, true)
    expect(rows.map((row) => `${row.place} ${row.time}`)).toEqual([
      'UTC 1:30:05 PM',
      'Tokyo 10:30:05 PM',
      'UTC-3:30 10:00:05 AM',
    ])
  })

  it('lists what is not a place and keeps the other clocks', () => {
    const { rows, unknown } = clocks('Zagreb\n\n Atlantis \nxx', AT)
    expect(rows.map((row) => row.place)).toEqual(['UTC', 'Zagreb'])
    expect(unknown).toEqual(['Atlantis', 'xx'])
    expect(clocks('', AT).rows).toHaveLength(1)
  })

  it('offers both kinds of clock', () => {
    expect(CLOCK_FIELD.data.map((item) => item.value)).toEqual(['24', '12'])
  })
})
