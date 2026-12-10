// A date and time in one time zone, as the clocks in other places show it.
import {
  clockGap,
  findZone,
  findZones,
  readWallTime,
  zoneLabel,
  zoneOffset,
  zoneStamp,
  zoneTimeToMs,
} from '#lib/time/zones.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [{ id: 'from', label: 'The time', wide: true }]
export const outputLabel = 'In the other places'

export const fields = [
  { id: 'when', type: 'datetime', label: 'Date and time (empty: now)', default: '' },
  {
    id: 'from',
    type: 'text',
    label: 'In (a city, a zone or an offset; empty: your zone)',
    default: '',
    placeholder: 'Zagreb, New York, UTC+2',
  },
  {
    id: 'to',
    type: 'textarea',
    label: 'Convert to (one place on each line)',
    default: 'UTC\nNew York\nLondon\nTokyo',
    required: true,
    rows: 5,
  },
  {
    id: 'clock',
    type: 'segmented',
    label: 'Clock',
    data: [
      { value: '24', label: '24-hour' },
      { value: '12', label: '12-hour' },
    ],
    default: '24',
  },
]

export function build({ when, from, to, clock }, random, now) {
  const home = findZone(from)
  const wall = readWallTime(when)
  if (when.trim() !== '' && !wall) {
    throw new ToolError('Choose both a date and a time, or leave the field empty for now.')
  }
  // "Now" is taken to the minute: that is all the clocks here show.
  const ms = wall ? zoneTimeToMs(wall, home) : Math.floor(now.getTime() / 60_000) * 60_000
  const twelve = clock === '12'
  const rows = findZones(to).map((zone) => [
    zoneLabel(ms, zone),
    zoneStamp(ms, zone, twelve),
    clockGap(zoneOffset(ms, zone) - zoneOffset(ms, home)),
  ])
  if (rows.length === 0) throw new ToolError('Type at least one place to convert to.')
  const widths = [0, 1].map((column) => Math.max(...rows.map((row) => row[column].length)))
  return {
    from: `${zoneStamp(ms, home, twelve)} in ${zoneLabel(ms, home)}`,
    text: rows
      .map(([place, time, gap]) => `${place.padEnd(widths[0])}  ${time.padEnd(widths[1])}  ${gap}`)
      .join('\n'),
  }
}

export const examples = [
  {
    values: { when: '2026-01-31T14:30', from: 'Zagreb', to: 'New York\nLondon\nTokyo\nMumbai' },
    output: {
      from: 'Sat 31 Jan 2026, 14:30 in Zagreb (UTC+1)',
      text: 'New York (UTC-5)   Sat 31 Jan 2026, 08:30  6 hours behind\nLondon (UTC)       Sat 31 Jan 2026, 13:30  1 hour behind\nTokyo (UTC+9)      Sat 31 Jan 2026, 22:30  8 hours ahead\nMumbai (UTC+5:30)  Sat 31 Jan 2026, 19:00  4 hours 30 minutes ahead',
    },
  },
  {
    values: { when: '2026-07-31T23:30', from: 'New York', to: 'UTC\nZagreb\n\nUTC-4', clock: '12' },
    output: {
      from: 'Fri 31 Jul 2026, 11:30 PM in New York (UTC-4)',
      text: 'UTC             Sat 1 Aug 2026, 3:30 AM    4 hours ahead\nZagreb (UTC+2)  Sat 1 Aug 2026, 5:30 AM    6 hours ahead\nUTC-4           Fri 31 Jul 2026, 11:30 PM  the same time',
    },
  },
  {
    values: { from: 'UTC', to: 'Sydney\nLos Angeles' },
    now: Date.UTC(2026, 11, 9, 10, 20, 30),
    output: {
      from: 'Wed 9 Dec 2026, 10:20 in UTC',
      text: 'Sydney (UTC+11)      Wed 9 Dec 2026, 21:20  11 hours ahead\nLos Angeles (UTC-8)  Wed 9 Dec 2026, 02:20  8 hours behind',
    },
  },
]

export const invalid = [
  { values: { from: 'Atlantis' } },
  { values: { to: 'Zagreb\nAtlantis' } },
  { values: { to: ' \n ' } },
  { values: { when: '2026-01-31' } },
]
