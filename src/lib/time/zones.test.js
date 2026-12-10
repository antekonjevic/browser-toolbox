import { describe, expect, it } from 'vitest'
import {
  ZONE_FIELD,
  clockTime,
  clockGap,
  findZone,
  findZones,
  formatMomentIn,
  localZone,
  offsetLabel,
  readMomentIn,
  readWallTime,
  shiftMomentIn,
  zoneLabel,
  zoneOffset,
  zoneParts,
  zoneStamp,
  zoneTimeToMs,
} from './zones.js'

const at = (text) => Date.parse(text)
const ZAGREB = { id: 'Europe/Zagreb', city: 'Zagreb' }
const NEW_YORK = { id: 'America/New_York', city: 'New York' }

describe('findZone', () => {
  it.each([
    ['Zagreb', 'Europe/Zagreb', 'Zagreb'],
    ['  new york ', 'America/New_York', 'New York'],
    ['europe/zagreb', 'Europe/Zagreb', 'Zagreb'],
    ['America/Argentina/Buenos_Aires', 'America/Argentina/Buenos_Aires', 'Buenos Aires'],
    ['buenos aires', 'America/Argentina/Buenos_Aires', 'Buenos Aires'],
    ['São Paulo', 'America/Sao_Paulo', 'Sao Paulo'],
    ['St. Johns', 'America/St_Johns', 'St Johns'],
    ['Los Ang', 'America/Los_Angeles', 'Los Angeles'],
    ['San Francisco', 'America/Los_Angeles', 'San Francisco'],
    ['mumbai', 'Asia/Kolkata', 'Mumbai'],
    ['RIO DE JANEIRO', 'America/Sao_Paulo', 'Rio de Janeiro'],
    ['Ho Chi Minh City', 'Asia/Ho_Chi_Minh', 'Ho Chi Minh City'],
    ['nyc', 'America/New_York', 'New York'],
    ['Kyiv', 'Europe/Kiev', 'Kyiv'],
    ['kathmandu', 'Asia/Katmandu', 'Kathmandu'],
    ['Yangon', 'Asia/Rangoon', 'Yangon'],
    ['Nuuk', 'America/Godthab', 'Nuuk'],
    ['Saigon', 'Asia/Ho_Chi_Minh', 'Saigon'],
    ['PT', 'America/Los_Angeles', 'Los Angeles'],
    ['cet', 'Europe/Paris', 'Paris'],
    ['UTC', 'UTC', 'UTC'],
    ['Zulu', 'UTC', 'UTC'],
    ['Asia/Kolkata', 'Asia/Kolkata', 'Kolkata'],
  ])('reads %s as %s', (text, id, city) => {
    const zone = findZone(text)
    // Some zones go by two names; either one is right.
    expect([
      id,
      new Intl.DateTimeFormat('en', { timeZone: id }).resolvedOptions().timeZone,
    ]).toContain(zone.id)
    if (zone.id === id) expect(zone.city).toBe(city)
  })

  it.each([
    ['UTC+2', 120, 'UTC+2'],
    ['utc-5', -300, 'UTC-5'],
    ['+05:30', 330, 'UTC+5:30'],
    ['GMT +0545', 345, 'UTC+5:45'],
    ['-0', 0, 'UTC'],
    ['+14', 840, 'UTC+14'],
  ])('reads the offset %s', (text, fixed, id) => {
    expect(findZone(text)).toEqual({ id, city: id, fixed })
  })

  it('reads nothing as the zone of the computer', () => {
    expect(findZone('')).toEqual(localZone())
    expect(findZone(' Local ')).toEqual(localZone())
    expect(localZone().id).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone)
  })

  it.each(['Atlantis', 'xy', 'San', 'UTC+15', '+05:75', 'Europe/Nowhere', '12:30'])(
    'refuses %s',
    (text) => {
      expect(() => findZone(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))
    },
  )

  it('says what it could not read', () => {
    expect(() => findZone('Atlantis')).toThrow(
      '“Atlantis” is not a place or time zone this tool knows.',
    )
    expect(() => findZone('UTC+15')).toThrow('further from UTC than any place on Earth')
  })
})

describe('times in a zone', () => {
  it('gives the offset in winter and in summer', () => {
    expect(zoneOffset(at('2026-01-31T12:00:00Z'), ZAGREB)).toBe(60)
    expect(zoneOffset(at('2026-07-31T12:00:00Z'), ZAGREB)).toBe(120)
    expect(zoneOffset(at('2026-01-31T12:00:00Z'), NEW_YORK)).toBe(-300)
    expect(zoneOffset(at('2026-01-31T12:00:00Z'), findZone('Kolkata'))).toBe(330)
    expect(zoneOffset(at('2026-01-31T12:00:00Z'), findZone('+05:45'))).toBe(345)
    expect(zoneOffset(0, { id: 'UTC', city: 'UTC' })).toBe(0)
  })

  it('gives the date and time in a zone', () => {
    expect(zoneParts(at('2026-01-31T23:30:15.900Z'), ZAGREB)).toEqual({
      year: 2026,
      month: 2,
      day: 1,
      hour: 0,
      minute: 30,
      second: 15,
      weekday: 0,
    })
    expect(zoneParts(at('2026-01-01T03:00:00Z'), NEW_YORK)).toMatchObject({
      year: 2025,
      month: 12,
      day: 31,
      hour: 22,
      weekday: 3,
    })
    expect(zoneParts(at('2026-01-31T23:30:00Z'), findZone('UTC-3'))).toMatchObject({
      day: 31,
      hour: 20,
      minute: 30,
    })
    expect(zoneParts(at('-000100-06-15T12:00:00Z'), { id: 'UTC', city: 'UTC' })).toMatchObject({
      year: -100,
      month: 6,
      day: 15,
    })
  })

  it('finds the moment of a clock time, in both directions of the year', () => {
    const wall = (text) => readWallTime(text)
    expect(zoneTimeToMs(wall('2026-01-31T14:30'), ZAGREB)).toBe(at('2026-01-31T13:30:00Z'))
    expect(zoneTimeToMs(wall('2026-07-31T14:30'), ZAGREB)).toBe(at('2026-07-31T12:30:00Z'))
    expect(zoneTimeToMs(wall('2026-01-31T08:30:05'), NEW_YORK)).toBe(at('2026-01-31T13:30:05Z'))
    expect(zoneTimeToMs(wall('2026-01-31T14:30'), findZone('UTC+5:30'))).toBe(
      at('2026-01-31T09:00:00Z'),
    )
    expect(zoneTimeToMs({ year: 2026, month: 1, day: 31 }, findZone('utc'))).toBe(
      at('2026-01-31T00:00:00Z'),
    )
  })

  it('reads a skipped time as the time the clocks jump to, and a doubled one as the first', () => {
    const wall = (text) => readWallTime(text)
    // 29 March 2026: 02:00 becomes 03:00 in Zagreb.
    expect(zoneTimeToMs(wall('2026-03-29T02:30'), ZAGREB)).toBe(at('2026-03-29T01:30:00Z'))
    expect(zoneTimeToMs(wall('2026-03-29T01:59'), ZAGREB)).toBe(at('2026-03-29T00:59:00Z'))
    expect(zoneTimeToMs(wall('2026-03-29T03:00'), ZAGREB)).toBe(at('2026-03-29T01:00:00Z'))
    // 25 October 2026: 03:00 becomes 02:00 again.
    expect(zoneTimeToMs(wall('2026-10-25T02:30'), ZAGREB)).toBe(at('2026-10-25T00:30:00Z'))
    expect(zoneTimeToMs(wall('2026-10-25T03:00'), ZAGREB)).toBe(at('2026-10-25T02:00:00Z'))
    // 8 March and 1 November 2026 in New York.
    expect(zoneTimeToMs(wall('2026-03-08T02:30'), NEW_YORK)).toBe(at('2026-03-08T07:30:00Z'))
    expect(zoneTimeToMs(wall('2026-11-01T01:30'), NEW_YORK)).toBe(at('2026-11-01T05:30:00Z'))
  })
})

describe('writing times and zones', () => {
  it('writes offsets, clock times, stamps and labels', () => {
    expect([0, 60, -300, 330, -210, 765].map(offsetLabel)).toEqual([
      'UTC',
      'UTC+1',
      'UTC-5',
      'UTC+5:30',
      'UTC-3:30',
      'UTC+12:45',
    ])
    expect(clockTime({ hour: 4, minute: 5 })).toBe('04:05')
    expect(zoneStamp(at('2026-01-31T13:30:00Z'), ZAGREB)).toBe('Sat 31 Jan 2026, 14:30')
    expect(zoneStamp(at('2026-01-31T13:30:59Z'), ZAGREB, true)).toBe('Sat 31 Jan 2026, 2:30 PM')
    expect(zoneStamp(at('2026-01-31T23:05:00Z'), ZAGREB, true)).toBe('Sun 1 Feb 2026, 12:05 AM')
    expect(zoneLabel(at('2026-01-31T13:30:00Z'), ZAGREB)).toBe('Zagreb (UTC+1)')
    expect(zoneLabel(at('2026-07-31T13:30:00Z'), ZAGREB)).toBe('Zagreb (UTC+2)')
    expect(zoneLabel(0, findZone('+2'))).toBe('UTC+2')
    expect(zoneLabel(0, findZone('utc'))).toBe('UTC')
  })

  it('reads the value of a date-and-time input', () => {
    expect(readWallTime('2026-01-31T14:30')).toEqual({
      year: 2026,
      month: 1,
      day: 31,
      hour: 14,
      minute: 30,
      second: 0,
    })
    expect(readWallTime(' 2026-01-31 14:30:45 ')).toMatchObject({ hour: 14, second: 45 })
    expect(readWallTime('2026-01-31')).toBeNull()
    expect(readWallTime('')).toBeNull()
  })
})

describe('written dates in a zone', () => {
  it('takes a date without a zone as the clock time there', () => {
    expect(readMomentIn('2026-01-31 14:30', ZAGREB)).toBe(at('2026-01-31T13:30:00Z'))
    expect(readMomentIn('31 Jan 2026 14:30:00.250', NEW_YORK)).toBe(at('2026-01-31T19:30:00.250Z'))
    expect(readMomentIn('2026-01-31', ZAGREB)).toBe(at('2026-01-30T23:00:00Z'))
    expect(readMomentIn('2026-07-31T14:30', findZone('utc'))).toBe(at('2026-07-31T14:30:00Z'))
  })

  it('keeps the zone a date names itself', () => {
    expect(readMomentIn('2026-01-31T14:30:00Z', ZAGREB)).toBe(at('2026-01-31T14:30:00Z'))
    expect(readMomentIn('2026-01-31 14:30 -05:00', ZAGREB)).toBe(at('2026-01-31T19:30:00Z'))
    expect(readMomentIn('Sat, 31 Jan 2026 14:30:00 +0100', NEW_YORK)).toBe(
      at('2026-01-31T13:30:00Z'),
    )
    expect(() => readMomentIn('someday', ZAGREB)).toThrow('is not a date this tool can read')
  })

  it('writes a moment for a zone', () => {
    const ms = at('2026-01-31T13:30:00Z')
    expect(formatMomentIn(ms, findZone('UTC'))).toBe('2026-01-31T13:30:00Z')
    expect(formatMomentIn(ms, ZAGREB)).toBe('2026-01-31T14:30:00+01:00')
    expect(formatMomentIn(ms, NEW_YORK, 'rfc')).toBe('Sat, 31 Jan 2026 08:30:00 -0500')
    expect(formatMomentIn(ms, findZone('+5:30'), 'plain')).toBe('2026-01-31 19:00:00 +05:30')
    expect(findZone(ZONE_FIELD.default).id).toBe('UTC')
  })
})

describe('shiftMomentIn', () => {
  const iso = (ms) => new Date(ms).toISOString()

  it('keeps the time on the clock across a clock change', () => {
    // 28 March 2026, 14:30 in Zagreb; the clocks go forward that night.
    const before = at('2026-03-28T13:30:00.250Z')
    expect(iso(shiftMomentIn(before, [[1, 'day']], ZAGREB))).toBe('2026-03-29T12:30:00.250Z')
    expect(iso(shiftMomentIn(before, [[24, 'hour']], ZAGREB))).toBe('2026-03-29T13:30:00.250Z')
    expect(iso(shiftMomentIn(before, [[1, 'week']], ZAGREB))).toBe('2026-04-04T12:30:00.250Z')
    expect(iso(shiftMomentIn(before, [[-1, 'month']], ZAGREB))).toBe('2026-02-28T13:30:00.250Z')
  })

  it('counts months on the calendar of the zone', () => {
    // 31 January 2026, 00:30 in Zagreb is still 30 January in UTC.
    const night = at('2026-01-30T23:30:00Z')
    expect(iso(shiftMomentIn(night, [[1, 'month']], ZAGREB))).toBe('2026-02-27T23:30:00.000Z')
    expect(iso(shiftMomentIn(night, [[1, 'month']], findZone('utc')))).toBe(
      '2026-02-28T23:30:00.000Z',
    )
    expect(
      iso(
        shiftMomentIn(
          night,
          [
            [6, 'month'],
            [-90, 'minute'],
          ],
          ZAGREB,
        ),
      ),
    ).toBe('2026-07-30T21:00:00.000Z')
    expect(shiftMomentIn(night, [], ZAGREB)).toBe(night)
  })
})

describe('lists of places and the gap between clocks', () => {
  it('reads one place on each line and skips empty lines', () => {
    expect(findZones('Zagreb\r\n\n  new york \nUTC+2\n').map((zone) => zone.id)).toEqual([
      'Europe/Zagreb',
      'America/New_York',
      'UTC+2',
    ])
    expect(findZones(' \n')).toEqual([])
    expect(() => findZones('Zagreb\nAtlantis')).toThrow('Atlantis')
  })

  it.each([
    [0, 'the same time'],
    [60, '1 hour ahead'],
    [-360, '6 hours behind'],
    [330, '5 hours 30 minutes ahead'],
    [-45, '45 minutes behind'],
    [765, '12 hours 45 minutes ahead'],
  ])('%i minutes is %s', (minutes, words) => {
    expect(clockGap(minutes)).toBe(words)
  })
})
