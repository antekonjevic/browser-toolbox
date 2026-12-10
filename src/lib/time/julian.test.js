import { describe, expect, it } from 'vitest'
import { toDay } from './dates.js'
import {
  JULIAN_KIND_FIELD,
  julianKind,
  julianToMs,
  msToJulian,
  ordinalCode,
  readOrdinalCode,
} from './julian.js'

describe('Julian Dates', () => {
  it.each([
    ['2000-01-01T12:00:00Z', 2451545, 51544.5],
    ['1970-01-01T00:00:00Z', 2440587.5, 40587],
    ['2026-01-31T00:00:00Z', 2461071.5, 61071],
    ['2026-01-31T14:30:15Z', 2461072.10434, 61071.60434],
    ['1858-11-17T00:00:00Z', 2400000.5, 0],
    ['1582-10-15T00:00:00Z', 2299160.5, -100840],
  ])('%s is JD %f and MJD %f', (date, jd, mjd) => {
    const ms = Date.parse(date)
    expect(msToJulian(ms)).toBe(jd)
    expect(msToJulian(ms, true)).toBe(mjd)
    expect(julianToMs(jd)).toBe(ms)
    expect(julianToMs(mjd, true)).toBe(ms)
  })

  it('starts at noon on 24 November 4714 BC', () => {
    expect(new Date(julianToMs(0)).toISOString()).toBe('-004713-11-24T12:00:00.000Z')
  })

  it('offers the four kinds, the year-and-day code first', () => {
    expect(JULIAN_KIND_FIELD.data.map((kind) => kind.value)).toEqual([
      'short',
      'ordinal',
      'jd',
      'mjd',
    ])
    expect(JULIAN_KIND_FIELD.default).toBe('short')
  })

  it.each([
    ['26031', 'short'],
    [' 99365 ', 'short'],
    ['26-031', 'short'],
    ['26 031', 'short'],
    ['2026031', 'ordinal'],
    ['1999365', 'ordinal'],
    ['2026-031', 'ordinal'],
    ['2026/400', 'ordinal'],
    ['2461071', 'jd'],
    ['2461071.5', 'jd'],
    ['2,461,071.5', 'jd'],
    // An early Julian Date that also reads as a day of a year: the code wins.
    ['2299160', 'ordinal'],
    ['2299500', 'jd'],
    ['2026000', 'jd'],
    ['2026367', 'jd'],
    ['0', 'jd'],
    ['-1.5', 'jd'],
    ['123456', 'jd'],
    ['someday', 'jd'],
  ])('tells the kind of %s by its shape: %s', (text, kind) => {
    expect(julianKind(text)).toBe(kind)
  })
})

describe('year-and-day codes', () => {
  it.each([
    [2026, 1, 31, '2026031', '26031'],
    [2024, 12, 31, '2024366', '24366'],
    [1999, 12, 31, '1999365', '99365'],
    [2005, 2, 1, '2005032', '05032'],
    [1950, 1, 1, '1950001', '50001'],
    [2049, 3, 1, '2049060', '49060'],
  ])('%i-%i-%i is %s and %s', (year, month, date, long, short) => {
    const day = toDay(year, month, date)
    expect(ordinalCode(day)).toBe(long)
    expect(ordinalCode(day, true)).toBe(short)
    expect(readOrdinalCode(long)).toBe(day)
    expect(readOrdinalCode(short, true)).toBe(day)
  })

  it('reads codes written with a separator', () => {
    expect(readOrdinalCode(' 2026-031 ')).toBe(toDay(2026, 1, 31))
    expect(readOrdinalCode('26/031', true)).toBe(toDay(2026, 1, 31))
    expect(readOrdinalCode('0900001')).toBe(toDay(900, 1, 1))
    expect(ordinalCode(toDay(900, 1, 1))).toBe('0900001')
  })

  it('refuses what is not a code, and days a year does not have', () => {
    expect(() => readOrdinalCode('26031')).toThrow('not a 7-digit')
    expect(() => readOrdinalCode('2026031', true)).toThrow('not a 5-digit')
    expect(() => readOrdinalCode('2026000')).toThrow('day 0 is not a day of 2026, which has 365')
    expect(() => readOrdinalCode('2026366')).toThrow('which has 365')
    expect(() => readOrdinalCode('24367', true)).toThrow('day 367 is not a day of 2024')
    expect(() => ordinalCode(toDay(-1, 1, 1))).toThrow('0 to 9999')
    expect(() => ordinalCode(toDay(10000, 1, 1))).toThrow('0 to 9999')
  })
})
