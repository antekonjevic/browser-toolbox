// A running pace from a distance and a time.
import { clockDuration, readDuration } from '#lib/time/durations.js'
import { ToolError } from '#toolkit/tool-error.js'

const KM_PER_MILE = 1.609344
const KM = { km: 1, mi: KM_PER_MILE, m: 0.001 }

export const inputs = [
  { id: 'distance', type: 'number', label: 'Distance', default: 10, min: 0 },
  {
    id: 'unit',
    type: 'select',
    label: 'Distance in',
    data: [
      { value: 'km', label: 'Kilometers' },
      { value: 'mi', label: 'Miles' },
      { value: 'm', label: 'Meters' },
    ],
    default: 'km',
  },
  {
    id: 'time',
    type: 'text',
    label: 'Time',
    default: '50:00',
    placeholder: '50:00 or 1:45:30',
    description: 'Minutes:seconds, or hours:minutes:seconds',
  },
]

export const outputs = [
  { id: 'perKm', label: 'Pace per kilometer', suffix: ' /km' },
  { id: 'perMile', label: 'Pace per mile', suffix: ' /mi' },
  { id: 'kmh', label: 'Speed', decimals: 2, suffix: ' km/h' },
  { id: 'mph', label: 'Speed in miles', decimals: 2, suffix: ' mph' },
  { id: 'fiveK', label: '5 km at this pace' },
  { id: 'tenK', label: '10 km at this pace' },
  { id: 'half', label: 'Half marathon at this pace' },
  { id: 'marathon', label: 'Marathon at this pace' },
]

/** Seconds in a finishing time. Two parts are minutes and seconds, as on a race clock. */
function readTime(text) {
  const trimmed = text.trim()
  if (trimmed === '') throw new ToolError('Type the time, such as 50:00 or 1:45:30.')
  const short = /^(\d+):([0-5]?\d(?:\.\d+)?)$/.exec(trimmed)
  if (short) return Number(short[1]) * 60 + Number(short[2])
  // A bare number is minutes: nobody times a run in hours or seconds alone.
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed) * 60
  return readDuration(trimmed)
}

/** 300 → "5:00"; an hour or more → "1:02:30". */
function clock(seconds) {
  const text = clockDuration(seconds)
  return text.startsWith('0:') ? text.slice(2).replace(/^0(?=\d)/, '') : text
}

export function calculate({ distance, unit, time }) {
  const seconds = readTime(time)
  const km = distance * KM[unit]
  if (km <= 0) throw new ToolError('Enter a distance above 0.')
  if (seconds <= 0) throw new ToolError('Enter a time above 0.')
  const perKm = seconds / km
  if (perKm > 86_400) throw new ToolError('That is slower than a day for a kilometer.')
  return {
    perKm: clock(perKm),
    perMile: clock(perKm * KM_PER_MILE),
    kmh: 3600 / perKm,
    mph: 3600 / perKm / KM_PER_MILE,
    fiveK: clockDuration(perKm * 5),
    tenK: clockDuration(perKm * 10),
    half: clockDuration(perKm * 21.0975),
    marathon: clockDuration(perKm * 42.195),
  }
}

export const examples = [
  {
    values: { distance: 10, unit: 'km', time: '50:00' },
    results: {
      perKm: '5:00',
      perMile: '8:03',
      kmh: 12,
      mph: 7.456454306848008,
      fiveK: '0:25:00',
      tenK: '0:50:00',
      half: '1:45:29',
      marathon: '3:30:59',
    },
  },
  {
    values: { distance: 26.21875, unit: 'mi', time: '3:59:59' },
    results: {
      perKm: '5:41',
      perMile: '9:09',
      kmh: 10.549479602750191,
      mph: 6.555142718244322,
      fiveK: '0:28:26',
      tenK: '0:56:52',
      half: '2:00:00',
      marathon: '3:59:59',
    },
  },
  {
    values: { distance: 400, unit: 'm', time: '1:12.5' },
    results: {
      perKm: '3:01',
      perMile: '4:52',
      kmh: 19.862068965517242,
      mph: 12.341717473403598,
      fiveK: '0:15:06',
      tenK: '0:30:13',
      half: '1:03:44',
      marathon: '2:07:28',
    },
  },
  {
    values: { distance: 5, unit: 'km', time: '27' },
    results: {
      perKm: '5:24',
      perMile: '8:41',
      kmh: 11.11111111111111,
      mph: 6.904124358192599,
      fiveK: '0:27:00',
      tenK: '0:54:00',
      half: '1:53:56',
      marathon: '3:47:51',
    },
  },
  {
    values: { distance: 21.0975, unit: 'km', time: '1h 45m 30s' },
    results: {
      perKm: '5:00',
      perMile: '8:03',
      kmh: 11.998578199052133,
      mph: 7.455570840697907,
      fiveK: '0:25:00',
      tenK: '0:50:00',
      half: '1:45:30',
      marathon: '3:31:00',
    },
  },
  {
    values: { distance: 1, unit: 'km', time: '75:00' },
    results: {
      perKm: '1:15:00',
      perMile: '2:00:42',
      kmh: 0.8,
      mph: 0.4970969537898672,
      fiveK: '6:15:00',
      tenK: '12:30:00',
      half: '26:22:19',
      marathon: '52:44:38',
    },
  },
]

export const invalid = [
  { values: { time: '' } },
  { values: { time: 'fast' } },
  { values: { time: '0:00' } },
  { values: { distance: 0 } },
  { values: { distance: 0.001, unit: 'm', time: '10:00:00' } },
]
