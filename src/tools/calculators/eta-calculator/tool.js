// When a trip ends, from its length and the speed.
import { standardTime } from '#lib/time/clock.js'
import { longDay, toDay } from '#lib/time/dates.js'
import { spellDuration } from '#lib/time/durations.js'
import { ToolError } from '#toolkit/tool-error.js'

// Kilometers in each unit of distance, and kilometers an hour in each unit of speed.
const KM = { km: 1, mi: 1.609344, nmi: 1.852 }
const KMH = { kmh: 1, mph: 1.609344, kn: 1.852, ms: 3.6 }

export const inputs = [
  { id: 'distance', type: 'number', label: 'Distance', default: 250, min: 0 },
  {
    id: 'unit',
    type: 'select',
    label: 'Distance in',
    data: [
      { value: 'km', label: 'Kilometers' },
      { value: 'mi', label: 'Miles' },
      { value: 'nmi', label: 'Nautical miles' },
    ],
    default: 'km',
  },
  { id: 'speed', type: 'number', label: 'Average speed', default: 100, min: 0 },
  {
    id: 'speedUnit',
    type: 'select',
    label: 'Speed in',
    data: [
      { value: 'kmh', label: 'Kilometers per hour' },
      { value: 'mph', label: 'Miles per hour' },
      { value: 'kn', label: 'Knots' },
      { value: 'ms', label: 'Meters per second' },
    ],
    default: 'kmh',
  },
  { id: 'stops', type: 'number', label: 'Stops and breaks', default: 0, min: 0, suffix: ' min' },
  { id: 'leaving', type: 'datetime', label: 'Leaving at (empty: now)', default: '' },
]

export const outputs = [
  { id: 'travel', label: 'Travel time' },
  { id: 'arrival', label: 'Arrival' },
  { id: 'moving', label: 'Time on the move' },
  { id: 'hours', label: 'Travel time in hours', decimals: 2 },
]

const two = (n) => String(n).padStart(2, '0')

/** The day count and the minute of the day of "2026-01-31T14:30"; of now when empty. */
function readStart(text, now) {
  if (text.trim() === '') {
    return {
      day: toDay(now.getFullYear(), now.getMonth() + 1, now.getDate()),
      minute: now.getHours() * 60 + now.getMinutes(),
    }
  }
  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(text.trim())
  const [year, month, date, hour, minute] = (parts ?? []).slice(1).map(Number)
  if (!parts || month > 12 || date > 31 || hour > 23 || minute > 59) {
    throw new ToolError('Choose the date and the time of leaving.')
  }
  return { day: toDay(year, month, date), minute: hour * 60 + minute }
}

export function calculate({ distance, unit, speed, speedUnit, stops, leaving }, now = new Date()) {
  if (speed <= 0) throw new ToolError('Enter a speed above 0.')
  const moving = Math.round(((distance * KM[unit]) / (speed * KMH[speedUnit])) * 60)
  const minutes = moving + Math.round(stops)
  // More than a century on the road is a typing mistake.
  if (!(minutes < 52_600_000)) throw new ToolError('That trip takes more than 100 years.')
  const start = readStart(leaving, now)
  // The clock is counted as it stands on the wall; a change to or from summer time on the way is not known here.
  const end = start.minute + minutes
  const minute = end % 1440
  const time = { hour: Math.floor(minute / 60), minute: minute % 60 }
  const clock = `${two(time.hour)}:${two(time.minute)}`
  return {
    travel: spellDuration(minutes * 60),
    arrival: `${longDay(start.day + Math.floor(end / 1440))}, ${clock} (${standardTime(time)})`,
    moving: spellDuration(moving * 60),
    hours: minutes / 60,
  }
}

export const examples = [
  {
    values: {
      distance: 250,
      unit: 'km',
      speed: 100,
      speedUnit: 'kmh',
      leaving: '2026-01-31T14:30',
    },
    results: {
      travel: '2 hours 30 minutes',
      arrival: 'Saturday, 31 January 2026, 17:00 (5:00 PM)',
      moving: '2 hours 30 minutes',
      hours: 2.5,
    },
  },
  {
    values: {
      distance: 380,
      unit: 'mi',
      speed: 62,
      speedUnit: 'mph',
      stops: 45,
      leaving: '2026-03-07T21:15',
    },
    results: {
      travel: '6 hours 53 minutes',
      arrival: 'Sunday, 8 March 2026, 04:08 (4:08 AM)',
      moving: '6 hours 8 minutes',
      hours: 6.883333333333334,
    },
  },
  {
    values: { distance: 120, unit: 'nmi', speed: 6, speedUnit: 'kn', leaving: '2026-12-30T08:00' },
    results: {
      travel: '20 hours',
      arrival: 'Thursday, 31 December 2026, 04:00 (4:00 AM)',
      moving: '20 hours',
      hours: 20,
    },
  },
  {
    values: { distance: 42.195, speed: 3, speedUnit: 'ms', leaving: '2026-04-19T09:00' },
    results: {
      travel: '3 hours 54 minutes',
      arrival: 'Sunday, 19 April 2026, 12:54 (12:54 PM)',
      moving: '3 hours 54 minutes',
      hours: 3.9,
    },
  },
  {
    values: { distance: 0, leaving: '2026-06-01T23:59' },
    results: {
      travel: '0 seconds',
      arrival: 'Monday, 1 June 2026, 23:59 (11:59 PM)',
      moving: '0 seconds',
      hours: 0,
    },
  },
]

export const invalid = [
  { values: { speed: 0 } },
  { values: { speed: -50 } },
  { values: { leaving: 'tomorrow' } },
  { values: { leaving: '2026-13-01T10:00' } },
  { values: { distance: 1e12, speed: 1 } },
]
