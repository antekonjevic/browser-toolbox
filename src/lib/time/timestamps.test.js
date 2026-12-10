import process from 'node:process'
import { afterEach, describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { formatMoment, localOffset, readMoment, timestampToMs } from './timestamps.js'

const NEW_YEAR = Date.UTC(2026, 0, 1)

// The tests run in UTC; a few change the zone to see local time at work.
afterEach(() => {
  process.env.TZ = 'UTC'
})

describe('timestampToMs', () => {
  it('takes commas between thousands and refuses a decimal comma', () => {
    expect(timestampToMs('1,767,225,600')).toEqual({ ms: NEW_YEAR, unit: 'seconds' })
    expect(() => timestampToMs('1767225600,5')).toThrow('A comma can only separate thousands')
  })

  it('tells the unit from the number of digits', () => {
    expect(timestampToMs('1767225600')).toEqual({ ms: NEW_YEAR, unit: 'seconds' })
    expect(timestampToMs('1767225600000')).toEqual({ ms: NEW_YEAR, unit: 'milliseconds' })
    expect(timestampToMs('1767225600000000')).toEqual({ ms: NEW_YEAR, unit: 'microseconds' })
    expect(timestampToMs('1767225600000000000')).toEqual({ ms: NEW_YEAR, unit: 'nanoseconds' })
    expect(timestampToMs('0')).toEqual({ ms: 0, unit: 'seconds' })
    expect(timestampToMs('99999999999').unit).toBe('seconds')
    expect(timestampToMs('100000000000').unit).toBe('milliseconds')
    expect(timestampToMs('99999999999999').unit).toBe('milliseconds')
    expect(timestampToMs('100000000000000').unit).toBe('microseconds')
    expect(timestampToMs('-1767225600000').unit).toBe('milliseconds')
  })

  it('takes the unit it is told', () => {
    expect(timestampToMs('1767225600', 'milliseconds')).toEqual({
      ms: 1767225600,
      unit: 'milliseconds',
    })
    expect(timestampToMs('5', 'nanoseconds').ms).toBe(0)
    expect(timestampToMs('5000000', 'nanoseconds').ms).toBe(5)
    expect(timestampToMs('2500', 'microseconds').ms).toBe(2)
  })

  it('reads spaces, commas and underscores between the digits', () => {
    expect(timestampToMs(' 1,767,225,600 ').ms).toBe(NEW_YEAR)
    expect(timestampToMs('1_767_225_600').ms).toBe(NEW_YEAR)
  })

  it('keeps the part of a second, down to the millisecond', () => {
    expect(timestampToMs('1767225600.57').ms).toBe(NEW_YEAR + 570)
    expect(timestampToMs('1767225600.123456').ms).toBe(NEW_YEAR + 123)
    expect(timestampToMs('1767225600000.9').ms).toBe(NEW_YEAR)
    expect(timestampToMs('0.5').ms).toBe(500)
  })

  it('is exact for numbers too long for a float', () => {
    expect(timestampToMs('1767225600002999999').ms).toBe(NEW_YEAR + 2)
    expect(timestampToMs('1767225600003000000').ms).toBe(NEW_YEAR + 3)
  })

  it('rounds a moment before 1970 down as well', () => {
    expect(timestampToMs('-1').ms).toBe(-1000)
    expect(timestampToMs('-0.5').ms).toBe(-500)
    expect(timestampToMs('-0.0005').ms).toBe(-1)
    expect(timestampToMs('-1500', 'microseconds').ms).toBe(-2)
    expect(timestampToMs('-2000', 'microseconds').ms).toBe(-2)
    expect(timestampToMs('-0').ms).toBe(0)
  })

  it('refuses what is not a number', () => {
    for (const text of ['', 'abc', '12a', '1e9', '1.2.3', '--1', '.5', '0x10'])
      expect(() => timestampToMs(text)).toThrow(ToolError)
    expect(() => timestampToMs(' soon ')).toThrow('\u{201c}soon\u{201d} is not a timestamp.')
  })

  it('refuses a moment no date can hold', () => {
    expect(timestampToMs('8640000000000', 'seconds').ms).toBe(8.64e15)
    expect(timestampToMs('-8640000000000', 'seconds').ms).toBe(-8.64e15)
    expect(() => timestampToMs('8640000000001', 'seconds')).toThrow(
      '8640000000001 seconds is further from 1970 than a date can be.',
    )
    expect(() => timestampToMs('-8640000000001', 'seconds')).toThrow(ToolError)
    expect(() => timestampToMs('9'.repeat(40))).toThrow('nanoseconds is further from 1970')
  })
})

describe('formatMoment', () => {
  const moment = Date.UTC(2026, 0, 31, 14, 5, 9)

  it('writes ISO 8601 in UTC by default', () => {
    expect(formatMoment(moment)).toBe('2026-01-31T14:05:09Z')
    expect(formatMoment(moment + 7)).toBe('2026-01-31T14:05:09.007Z')
    expect(formatMoment(0)).toBe('1970-01-01T00:00:00Z')
  })

  it('writes the time of another zone', () => {
    expect(formatMoment(moment, { offset: 60 })).toBe('2026-01-31T15:05:09+01:00')
    expect(formatMoment(moment, { offset: -480 })).toBe('2026-01-31T06:05:09-08:00')
    expect(formatMoment(moment, { offset: 345 })).toBe('2026-01-31T19:50:09+05:45')
    expect(formatMoment(moment, { offset: 600 })).toBe('2026-02-01T00:05:09+10:00')
    expect(formatMoment(moment, { offset: 0 })).toBe('2026-01-31T14:05:09+00:00')
  })

  it('writes the RFC 2822 form', () => {
    expect(formatMoment(moment, { format: 'rfc' })).toBe('Sat, 31 Jan 2026 14:05:09 +0000')
    expect(formatMoment(moment + 500, { format: 'rfc', offset: -210 })).toBe(
      'Sat, 31 Jan 2026 10:35:09 -0330',
    )
  })

  it('writes the plain form', () => {
    expect(formatMoment(moment, { format: 'plain' })).toBe('2026-01-31 14:05:09 UTC')
    expect(formatMoment(moment + 120, { format: 'plain', offset: 120 })).toBe(
      '2026-01-31 16:05:09.120 +02:00',
    )
  })

  it('writes years outside 0 to 9999 with a sign and six digits', () => {
    expect(formatMoment(Date.UTC(12026, 0, 1))).toBe('+012026-01-01T00:00:00Z')
    expect(formatMoment(Date.UTC(-44, 2, 15))).toBe('-000044-03-15T00:00:00Z')
    const early = new Date(0)
    early.setUTCFullYear(33, 3, 3)
    expect(formatMoment(early.getTime())).toBe('0033-04-03T00:00:00Z')
  })
})

describe('localOffset', () => {
  it('gives the minutes east of UTC', () => {
    expect(localOffset(NEW_YEAR)).toBe(0)
    process.env.TZ = 'America/New_York'
    expect(localOffset(NEW_YEAR)).toBe(-300)
    expect(localOffset(Date.UTC(2026, 6, 1))).toBe(-240)
    process.env.TZ = 'Asia/Kolkata'
    expect(localOffset(NEW_YEAR)).toBe(330)
  })
})

describe('readMoment', () => {
  const afternoon = Date.UTC(2026, 0, 31, 14, 30)

  it.each([
    ['2026-01-31', Date.UTC(2026, 0, 31)],
    ['2026-01-31T14:30', afternoon],
    ['2026-01-31 14:30', afternoon],
    ['2026-01-31 14:30:00', afternoon],
    ['2026-01-31T14:30:00Z', afternoon],
    ['2026-01-31t14:30:00z', afternoon],
    ['2026-01-31 14:30 UTC', afternoon],
    ['2026-01-31 14:30 GMT', afternoon],
    ['2026-01-31T15:30:00+01:00', afternoon],
    ['2026-01-31T15:30:00+0100', afternoon],
    ['2026-01-31T15:30:00+01', afternoon],
    ['2026-01-31T06:30:00-08:00', afternoon],
    ['2026-01-31T20:15:00+05:45', afternoon],
    ['2026-01-31T14:30:00.250Z', afternoon + 250],
    ['2026-01-31T14:30:00,5Z', afternoon + 500],
    ['2026-01-31T14:30:00.123456789Z', afternoon + 123],
    ['  2026-01-31 9:05  ', Date.UTC(2026, 0, 31, 9, 5)],
    ['+012026-01-01', Date.UTC(12026, 0, 1)],
    ['-000044-03-15', Date.UTC(-44, 2, 15)],
    ['2024-02-29', Date.UTC(2024, 1, 29)],
  ])('reads the ISO 8601 date %j', (text, ms) => {
    expect(readMoment(text)).toBe(ms)
  })

  it.each([
    ['31 Jan 2026', Date.UTC(2026, 0, 31)],
    ['31 Jan 2026 14:30', afternoon],
    ['31 Jan 2026 14:30:00 +0000', afternoon],
    ['Sat, 31 Jan 2026 15:30:00 +0100', afternoon],
    ['Sat 31 Jan 2026 14:30:00 GMT', afternoon],
    ['31 January 2026 14:30:00 UT', afternoon],
    ['31 JAN. 2026 14:30 Z', afternoon],
    ['31 jan 2026 06:30 -08:00', afternoon],
    ['1 Dec 2026', Date.UTC(2026, 11, 1)],
  ])('reads the RFC 2822 date %j', (text, ms) => {
    expect(readMoment(text)).toBe(ms)
  })

  it('leaves other ways of writing to the browser, as UTC unless a zone is given', () => {
    expect(readMoment('January 31, 2026 14:30')).toBe(afternoon)
    expect(readMoment('Jan 31 2026 14:30:00 GMT+0100')).toBe(afternoon - 3600000)
    expect(readMoment('1/31/2026')).toBe(Date.UTC(2026, 0, 31))
  })

  it.each([
    '',
    'tomorrow',
    '2026-13-01',
    '2026-00-10',
    '2026-02-30',
    '2025-02-29',
    '2026-01-31 24:00',
    '2026-01-31 14:60',
    '2026-01-31 14:30:60',
    '31 Foo 2026',
    '32 Jan 2026',
    '31 Jan 2026 25:00',
  ])('refuses %j', (text) => {
    expect(() => readMoment(text)).toThrow(ToolError)
    expect(() => readMoment(text)).toThrow('is not a date this tool can read')
  })

  it('reads a date without a zone as local time when asked', () => {
    process.env.TZ = 'America/New_York'
    expect(readMoment('2026-01-31 14:30', { local: true })).toBe(afternoon + 5 * 3600000)
    expect(readMoment('2026-07-01 12:00:00.250', { local: true })).toBe(
      Date.UTC(2026, 6, 1, 16, 0, 0, 250),
    )
    expect(readMoment('31 Jan 2026 14:30', { local: true })).toBe(afternoon + 5 * 3600000)
    expect(readMoment('January 31, 2026 14:30', { local: true })).toBe(afternoon + 5 * 3600000)
    // A zone in the text still wins.
    expect(readMoment('2026-01-31 14:30Z', { local: true })).toBe(afternoon)
    expect(readMoment('2026-01-31 14:30')).toBe(afternoon)
  })
})
