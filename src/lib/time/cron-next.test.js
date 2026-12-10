import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { nextRuns } from './cron-next.js'
import { parseCron } from './cron.js'
import { findZone } from './zones.js'

/** The next runs as UTC times without the seconds: "2026-12-11 09:00". */
function runs(expression, from, count = 3, place = 'UTC') {
  return nextRuns(parseCron(expression), Date.parse(from), findZone(place), count).map((ms) =>
    new Date(ms)
      .toISOString()
      .replace('T', ' ')
      .replace(/:00\.000Z$/, ''),
  )
}
// Thursday.
const FROM = '2026-12-10T12:40:00Z'

describe('nextRuns', () => {
  it('finds the next times of a plain expression', () => {
    expect(runs('0 9 * * 1-5', FROM)).toEqual([
      '2026-12-11 09:00',
      '2026-12-14 09:00',
      '2026-12-15 09:00',
    ])
    expect(runs('*/15 * * * *', FROM, 4)).toEqual([
      '2026-12-10 12:45',
      '2026-12-10 13:00',
      '2026-12-10 13:15',
      '2026-12-10 13:30',
    ])
    expect(runs('5,35 8-9 * * *', FROM, 5)).toEqual([
      '2026-12-11 08:05',
      '2026-12-11 08:35',
      '2026-12-11 09:05',
      '2026-12-11 09:35',
      '2026-12-12 08:05',
    ])
    expect(runs('0 0 1 jan,jul *', FROM)).toEqual([
      '2027-01-01 00:00',
      '2027-07-01 00:00',
      '2028-01-01 00:00',
    ])
    expect(runs('@weekly', FROM, 2)).toEqual(['2026-12-13 00:00', '2026-12-20 00:00'])
  })

  it('starts after the moment it is given, not on it', () => {
    expect(runs('40 12 * * *', FROM, 1)).toEqual(['2026-12-11 12:40'])
    expect(runs('40 12 * * *', '2026-12-10T12:39:59Z', 1)).toEqual(['2026-12-10 12:40'])
    expect(runs('* * * * *', '2026-12-10T12:40:30Z', 1)).toEqual(['2026-12-10 12:41'])
  })

  it('counts seconds when there are six fields', () => {
    expect(runs('*/20 * * * * *', '2026-12-10T12:40:30Z')).toEqual([
      '2026-12-10 12:40:40.000Z',
      '2026-12-10 12:41',
      '2026-12-10 12:41:20.000Z',
    ])
    expect(runs('30 0 9 * * *', FROM, 1)).toEqual(['2026-12-11 09:00:30.000Z'])
  })

  it('runs on a day that fits either day field when both are set', () => {
    expect(runs('0 0 13 * 5', FROM, 4)).toEqual([
      '2026-12-11 00:00',
      '2026-12-13 00:00',
      '2026-12-18 00:00',
      '2026-12-25 00:00',
    ])
  })

  it('wants both where a day field starts with a star', () => {
    expect(runs('0 0 */2 * 1', FROM)).toEqual([
      '2026-12-21 00:00',
      '2027-01-11 00:00',
      '2027-01-25 00:00',
    ])
    // Every third day of the week is Sunday, Wednesday and Saturday.
    expect(runs('0 0 1-7 * */3', FROM)).toEqual([
      '2027-01-02 00:00',
      '2027-01-03 00:00',
      '2027-01-06 00:00',
    ])
  })

  it('knows Sunday as 0 and as 7', () => {
    expect(runs('0 0 * * 7', FROM, 1)).toEqual(['2026-12-13 00:00'])
    expect(runs('0 0 * * 0', FROM, 1)).toEqual(['2026-12-13 00:00'])
    expect(runs('0 0 * * fri-sun', FROM)).toEqual([
      '2026-12-11 00:00',
      '2026-12-12 00:00',
      '2026-12-13 00:00',
    ])
    expect(runs('0 0 * * 7/3', FROM)).toEqual([
      '2026-12-12 00:00',
      '2026-12-13 00:00',
      '2026-12-16 00:00',
    ])
  })

  it('finds the last day and the last working day of a month', () => {
    expect(runs('0 0 L * *', FROM)).toEqual([
      '2026-12-31 00:00',
      '2027-01-31 00:00',
      '2027-02-28 00:00',
    ])
    // January 2027 ends on a Sunday, February on a Sunday, March on a Wednesday.
    expect(runs('0 0 LW * *', '2027-01-01T00:00:00Z')).toEqual([
      '2027-01-29 00:00',
      '2027-02-26 00:00',
      '2027-03-31 00:00',
    ])
    // July 2027 ends on a Saturday.
    expect(runs('0 0 LW 7 *', '2027-01-01T00:00:00Z', 1)).toEqual(['2027-07-30 00:00'])
  })

  it('finds the working day nearest to a day, inside the month', () => {
    // 15 August 2026 is a Saturday, 15 November a Sunday.
    expect(runs('0 0 15W 8,11 *', '2026-01-01T00:00:00Z', 2)).toEqual([
      '2026-08-14 00:00',
      '2026-11-16 00:00',
    ])
    // 1 August 2026 is a Saturday: not the Friday of July.
    expect(runs('0 0 1W 8 *', '2026-01-01T00:00:00Z', 1)).toEqual(['2026-08-03 00:00'])
    // 31 January 2027 is a Sunday: not the Monday of February.
    expect(runs('0 0 31W 1 *', '2026-12-10T00:00:00Z', 1)).toEqual(['2027-01-29 00:00'])
    // June has 30 days, and its last stands in for the 31st.
    expect(runs('0 0 31W 6 *', '2026-01-01T00:00:00Z', 1)).toEqual(['2026-06-30 00:00'])
    expect(runs('0 0 10W 12 *', FROM, 1)).toEqual(['2027-12-10 00:00'])
  })

  it('finds the nth and the last of a weekday in a month', () => {
    expect(runs('0 8 * * 1#1', FROM)).toEqual([
      '2027-01-04 08:00',
      '2027-02-01 08:00',
      '2027-03-01 08:00',
    ])
    expect(runs('0 0 * * 5L', FROM)).toEqual([
      '2026-12-25 00:00',
      '2027-01-29 00:00',
      '2027-02-26 00:00',
    ])
    expect(runs('0 0 * * 4#5,2L', FROM)).toEqual([
      '2026-12-29 00:00',
      '2026-12-31 00:00',
      '2027-01-26 00:00',
    ])
  })

  it('gives fewer runs, or none, when a date comes that rarely', () => {
    expect(runs('0 0 29 2 *', FROM, 2)).toEqual(['2028-02-29 00:00', '2032-02-29 00:00'])
    expect(runs('0 0 * 2 1#5', FROM, 5)).toEqual([
      '2044-02-29 00:00',
      '2072-02-29 00:00',
      '2112-02-29 00:00',
    ])
    expect(runs('0 0 31 2 *', FROM)).toEqual([])
    expect(runs('0 0 31 4,6,9,11 *', FROM)).toEqual([])
  })

  it('has nothing to list for @reboot', () => {
    expect(() => runs('@reboot', FROM)).toThrow(ToolError)
  })

  it('goes by the clock of the zone', () => {
    expect(runs('0 9 * * *', FROM, 2, 'UTC+5:30')).toEqual(['2026-12-11 03:30', '2026-12-12 03:30'])
    expect(runs('0 9 * * *', FROM, 2, 'Europe/Zagreb')).toEqual([
      '2026-12-11 08:00',
      '2026-12-12 08:00',
    ])
    // Tokyo is already at Friday.
    expect(runs('0 0 * * fri', '2026-12-10T14:00:00Z', 1, 'Asia/Tokyo')).toEqual([
      '2026-12-10 15:00',
    ])
  })

  it('runs a time the clocks skip at the moment they jump, once', () => {
    // Zagreb goes from 02:00 to 03:00 on 28 March 2027.
    expect(runs('30 2 * * *', '2027-03-27T11:00:00Z', 3, 'Europe/Zagreb')).toEqual([
      '2027-03-28 01:00',
      '2027-03-29 00:30',
      '2027-03-30 00:30',
    ])
    expect(runs('0,30 2 * * *', '2027-03-27T11:00:00Z', 2, 'Europe/Zagreb')).toEqual([
      '2027-03-28 01:00',
      '2027-03-29 00:00',
    ])
    expect(runs('0 * * * *', '2027-03-27T23:30:00Z', 3, 'Europe/Zagreb')).toEqual([
      '2027-03-28 00:00',
      '2027-03-28 01:00',
      '2027-03-28 02:00',
    ])
  })

  it('runs a time that comes twice the first time only', () => {
    // New York goes from 02:00 back to 01:00 on 7 November 2027.
    expect(runs('30 1 * * *', '2027-11-06T16:00:00Z', 2, 'America/New_York')).toEqual([
      '2027-11-07 05:30',
      '2027-11-08 06:30',
    ])
    expect(runs('*/30 * * * *', '2027-11-07T04:45:00Z', 3, 'America/New_York')).toEqual([
      '2027-11-07 05:00',
      '2027-11-07 05:30',
      '2027-11-07 07:00',
    ])
    // Counted from inside the second hour.
    expect(runs('*/30 * * * *', '2027-11-07T06:10:00Z', 1, 'America/New_York')).toEqual([
      '2027-11-07 07:00',
    ])
  })

  it('copes with a day that a zone left out', () => {
    // Samoa had no 30 December 2011.
    expect(runs('0 12 30 12 *', '2011-12-29T00:00:00Z', 1, 'Pacific/Apia')).toEqual([
      '2011-12-30 10:00',
    ])
  })
})
