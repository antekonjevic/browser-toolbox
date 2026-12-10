import { describe, expect, it } from 'vitest'
import { findZone } from './zones.js'
import { clockTimeIn, dateTimeGroup, readDateTimeGroup, zuluTime } from './zulu.js'

const NOW = Date.parse('2026-12-09T23:20:30Z')
const iso = (ms) => new Date(ms).toISOString()

describe('Zulu time', () => {
  it('writes the time and the date-time group', () => {
    const ms = Date.parse('2026-01-31T13:30:59Z')
    expect(zuluTime(ms)).toBe('1330Z')
    expect(dateTimeGroup(ms)).toBe('311330ZJAN26')
    expect(dateTimeGroup(Date.parse('2027-12-01T00:05:00Z'))).toBe('010005ZDEC27')
    expect(dateTimeGroup(Date.parse('2005-06-09T09:00:00Z'))).toBe('090900ZJUN05')
    expect(dateTimeGroup(Date.parse('0005-06-09T09:00:00Z'))).toBe('090900ZJUN05')
  })

  it.each([
    ['311330ZJAN26', '2026-01-31T13:30:00.000Z'],
    ['311330Z JAN 26', '2026-01-31T13:30:00.000Z'],
    [' 311330z jan 2026 ', '2026-01-31T13:30:00.000Z'],
    ['010045ZJAN27', '2027-01-01T00:45:00.000Z'],
    ['290000ZFEB24', '2024-02-29T00:00:00.000Z'],
    ['091200Z', '2026-12-09T12:00:00.000Z'],
    ['091200ZNOV', '2026-11-09T12:00:00.000Z'],
    ['091200 Z 1999', '1999-12-09T12:00:00.000Z'],
  ])('reads %s', (text, date) => {
    expect(iso(readDateTimeGroup(text, NOW))).toBe(date)
  })

  it('leaves alone what is not a date-time group', () => {
    expect(readDateTimeGroup('1330Z', NOW)).toBeNull()
    expect(readDateTimeGroup('2026-01-31T13:30Z', NOW)).toBeNull()
    expect(readDateTimeGroup('311330JJAN26', NOW)).toBeNull()
    expect(readDateTimeGroup('', NOW)).toBeNull()
  })

  it('counts from the real clock when it is given none', () => {
    const year = new Date().getUTCFullYear()
    expect(new Date(readDateTimeGroup('011200ZJAN')).getUTCFullYear()).toBe(year)
  })

  it.each(['321330ZJAN26', '302400ZJAN26', '301260ZJAN26', '290000ZFEB26', '011200ZXYZ26'])(
    'refuses %s',
    (text) => {
      expect(() => readDateTimeGroup(text, NOW)).toThrow('not a date-time group that exists')
    },
  )

  it('puts a time of day on today in the zone', () => {
    // 23:20 UTC on 9 December is already the 10th in Zagreb and still the 9th in New York.
    expect(iso(clockTimeIn('2:30 PM', findZone('Zagreb'), NOW))).toBe('2026-12-10T13:30:00.000Z')
    expect(iso(clockTimeIn('1430', findZone('New York'), NOW))).toBe('2026-12-09T19:30:00.000Z')
    expect(iso(clockTimeIn('14:30:15', findZone('UTC'), NOW))).toBe('2026-12-09T14:30:15.000Z')
    expect(iso(clockTimeIn('midnight', findZone('UTC+5:30'), NOW))).toBe('2026-12-09T18:30:00.000Z')
    expect(clockTimeIn('2026-01-31 14:30', findZone('UTC'), NOW)).toBeNull()
    expect(() => clockTimeIn('2530Z', findZone('UTC'), NOW)).toThrow('not a time of day')
    expect(() => clockTimeIn(' 2575 ', findZone('UTC'), NOW)).toThrow('“2575” is not a time')
    const today = new Date().toISOString().slice(0, 10)
    expect(iso(clockTimeIn('noon', findZone('UTC')))).toBe(`${today}T12:00:00.000Z`)
  })
})
