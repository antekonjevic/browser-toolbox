import { describe, expect, it } from 'vitest'
import { militaryTime, readClock, standardTime } from './clock.js'

describe('readClock', () => {
  it.each([
    ['2:30 PM', 14, 30, 0, false],
    ['2:30pm', 14, 30, 0, false],
    ['2 pm', 14, 0, 0, false],
    ['12 AM', 0, 0, 0, false],
    ['12:05 a.m.', 0, 5, 0, false],
    ['12 PM', 12, 0, 0, false],
    ['11.59.58 P.M.', 23, 59, 58, true],
    ['14:30', 14, 30, 0, false],
    ['9:05:07', 9, 5, 7, true],
    ['1430', 14, 30, 0, false],
    ['930', 9, 30, 0, false],
    ['143015', 14, 30, 15, true],
    ['0930 hours', 9, 30, 0, false],
    ['1430Z', 14, 30, 0, false],
    ['14:30 zulu', 14, 30, 0, false],
    ['0000', 0, 0, 0, false],
    ['2400', 0, 0, 0, false],
    ['24:00', 0, 0, 0, false],
    [' Noon ', 12, 0, 0, false],
    ['midnight', 0, 0, 0, false],
  ])('reads %s', (text, hour, minute, second, seconds) => {
    expect(readClock(text)).toEqual({ hour, minute, second, seconds })
  })

  it.each(['', '13 PM', '0:30 AM', '2:60 PM', '25:00', '2460', '2401', '14:30:61', '14', 'soon'])(
    'gives null for %j',
    (text) => {
      expect(readClock(text)).toBeNull()
    },
  )
})

describe('writing times', () => {
  it.each([
    ['2:30 PM', '1430', '14:30', '2:30 PM'],
    ['12 AM', '0000', '00:00', '12:00 AM'],
    ['12:00:01 PM', '120001', '12:00:01', '12:00:01 PM'],
    ['0905', '0905', '09:05', '9:05 AM'],
    ['23:59:59', '235959', '23:59:59', '11:59:59 PM'],
  ])('%s', (text, military, colon, standard) => {
    const time = readClock(text)
    expect(militaryTime(time)).toBe(military)
    expect(militaryTime(time, true)).toBe(colon)
    expect(standardTime(time)).toBe(standard)
  })
})
