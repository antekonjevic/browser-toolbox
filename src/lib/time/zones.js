// Time zones by name or by city, with the rules read from the browser's own
// time zone data (Intl). A zone is { id, city }, or { id, city, fixed } for a
// plain offset from UTC in minutes.
import { ToolError } from '#toolkit/tool-error.js'
import { standardTime } from './clock.js'
import { shiftMoment } from './relative.js'
import { formatMoment, readMoment } from './timestamps.js'

const MINUTE = 60_000
const DAY = 86_400_000

// Cities people type that have no zone of their own. They keep their name.
const CITIES = {
  'new york city': 'America/New_York',
  washington: 'America/New_York',
  boston: 'America/New_York',
  miami: 'America/New_York',
  atlanta: 'America/New_York',
  houston: 'America/Chicago',
  dallas: 'America/Chicago',
  'san francisco': 'America/Los_Angeles',
  seattle: 'America/Los_Angeles',
  'las vegas': 'America/Los_Angeles',
  montreal: 'America/Toronto',
  ottawa: 'America/Toronto',
  rio: 'America/Sao_Paulo',
  'rio de janeiro': 'America/Sao_Paulo',
  brasilia: 'America/Sao_Paulo',
  edinburgh: 'Europe/London',
  manchester: 'Europe/London',
  munich: 'Europe/Berlin',
  frankfurt: 'Europe/Berlin',
  hamburg: 'Europe/Berlin',
  milan: 'Europe/Rome',
  barcelona: 'Europe/Madrid',
  geneva: 'Europe/Zurich',
  // Renamed places go by the older name of their zone: every browser has it.
  kyiv: 'Europe/Kiev',
  kiev: 'Europe/Kiev',
  kathmandu: 'Asia/Katmandu',
  katmandu: 'Asia/Katmandu',
  yangon: 'Asia/Rangoon',
  rangoon: 'Asia/Rangoon',
  nuuk: 'America/Godthab',
  'st petersburg': 'Europe/Moscow',
  ankara: 'Europe/Istanbul',
  'tel aviv': 'Asia/Jerusalem',
  'abu dhabi': 'Asia/Dubai',
  islamabad: 'Asia/Karachi',
  delhi: 'Asia/Kolkata',
  'new delhi': 'Asia/Kolkata',
  mumbai: 'Asia/Kolkata',
  bangalore: 'Asia/Kolkata',
  bengaluru: 'Asia/Kolkata',
  chennai: 'Asia/Kolkata',
  hyderabad: 'Asia/Kolkata',
  kolkata: 'Asia/Kolkata',
  calcutta: 'Asia/Kolkata',
  beijing: 'Asia/Shanghai',
  shenzhen: 'Asia/Shanghai',
  guangzhou: 'Asia/Shanghai',
  hanoi: 'Asia/Ho_Chi_Minh',
  saigon: 'Asia/Ho_Chi_Minh',
  'ho chi minh': 'Asia/Ho_Chi_Minh',
  'ho chi minh city': 'Asia/Ho_Chi_Minh',
  osaka: 'Asia/Tokyo',
  canberra: 'Australia/Sydney',
  wellington: 'Pacific/Auckland',
  'cape town': 'Africa/Johannesburg',
}

// The usual abbreviations, each as the zone that keeps its clock.
const ABBREVIATIONS = {
  nyc: 'America/New_York',
  et: 'America/New_York',
  est: 'America/New_York',
  edt: 'America/New_York',
  ct: 'America/Chicago',
  cst: 'America/Chicago',
  cdt: 'America/Chicago',
  mt: 'America/Denver',
  mst: 'America/Denver',
  mdt: 'America/Denver',
  pt: 'America/Los_Angeles',
  pst: 'America/Los_Angeles',
  pdt: 'America/Los_Angeles',
  akst: 'America/Anchorage',
  hst: 'Pacific/Honolulu',
  bst: 'Europe/London',
  wet: 'Europe/Lisbon',
  cet: 'Europe/Paris',
  cest: 'Europe/Paris',
  eet: 'Europe/Helsinki',
  eest: 'Europe/Helsinki',
  msk: 'Europe/Moscow',
  ist: 'Asia/Kolkata',
  sgt: 'Asia/Singapore',
  hkt: 'Asia/Hong_Kong',
  jst: 'Asia/Tokyo',
  kst: 'Asia/Seoul',
  aest: 'Australia/Sydney',
  aedt: 'Australia/Sydney',
  nzst: 'Pacific/Auckland',
  nzdt: 'Pacific/Auckland',
}

const HERE = ['', 'local', 'here', 'mine', 'my time', 'my time zone']
const UTC = ['utc', 'gmt', 'z', 'zulu']

/** A name without what people leave out: capitals, accents, dots and underscores. */
const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[._]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const cityOf = (id) => id.split('/').at(-1).replaceAll('_', ' ')
/** "rio de janeiro" as "Rio de Janeiro". */
const titled = (key) => key.replace(/\b(?!de\b)[a-z]/g, (letter) => letter.toUpperCase())
const named = (id) => ({ id, city: cityOf(id) })

/** "UTC", "UTC+1", "UTC-5", "UTC+5:30" */
export function offsetLabel(minutes) {
  if (minutes === 0) return 'UTC'
  const size = Math.abs(minutes)
  const rest = size % 60
  return `UTC${minutes < 0 ? '-' : '+'}${Math.floor(size / 60)}${rest ? `:${String(rest).padStart(2, '0')}` : ''}`
}

/** The zone the computer is set to. */
export const localZone = () => named(new Intl.DateTimeFormat().resolvedOptions().timeZone)

let known
/** Every zone the browser knows, with its name and its city in folded form. */
function knownZones() {
  known ??= Intl.supportedValuesOf('timeZone').map((id) => ({
    id,
    key: fold(id),
    city: fold(cityOf(id)),
  }))
  return known
}

/**
 * The zone a person means by a city ("Zagreb", "new york"), a zone name
 * ("Europe/Zagreb"), an abbreviation ("CET", "PT"), or an offset ("UTC+2",
 * "-05:30"). Nothing at all is the computer's own zone.
 */
export function findZone(text) {
  const key = fold(text)
  if (HERE.includes(key)) return localZone()
  if (UTC.includes(key)) return named('UTC')
  const offset = /^(?:utc|gmt)? ?([+-]) ?(\d{1,2})(?::?(\d{2}))?$/.exec(key)
  if (offset) {
    const minutes = Number(offset[2]) * 60 + Number(offset[3] ?? 0)
    if (minutes > 14 * 60 || Number(offset[3] ?? 0) > 59) {
      throw new ToolError(`“${text.trim()}” is further from UTC than any place on Earth.`)
    }
    const fixed = offset[1] === '-' ? 0 - minutes : minutes
    return { id: offsetLabel(fixed), city: offsetLabel(fixed), fixed }
  }
  if (CITIES[key]) return { id: CITIES[key], city: titled(key) }
  if (ABBREVIATIONS[key]) return named(ABBREVIATIONS[key])
  const zones = knownZones()
  const starts = key.length >= 3 ? zones.filter((zone) => zone.city.startsWith(key)) : []
  const hit =
    zones.find((zone) => zone.key === key) ??
    zones.find((zone) => zone.city === key) ??
    // The start of a city's name, when only one city starts that way.
    (starts.length === 1 ? starts[0] : undefined)
  if (hit) return named(hit.id)
  try {
    // Older names of zones are not in the list, but still have their rules.
    const id = text.trim().replace(/\s+/g, '_')
    return named(new Intl.DateTimeFormat('en', { timeZone: id }).resolvedOptions().timeZone)
  } catch {
    throw new ToolError(
      `“${text.trim()}” is not a place or time zone this tool knows. Try a large city such as Berlin or Tokyo, a zone such as Europe/Zagreb, or an offset such as UTC+2.`,
    )
  }
}

const formats = new Map()
function formatOf(id) {
  if (!formats.has(id)) {
    formats.set(
      id,
      new Intl.DateTimeFormat('en-US', {
        timeZone: id,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        era: 'short',
      }),
    )
  }
  return formats.get(id)
}

/** Milliseconds since 1970 of a date and time read as UTC; years below 100 are not 19xx. */
function utc({ year, month, day, hour = 0, minute = 0, second = 0 }) {
  const moment = new Date(0)
  moment.setUTCFullYear(year, month - 1, day)
  moment.setUTCHours(hour, minute, second, 0)
  return moment.getTime()
}

/** The date and the clock time in a zone at a moment, with the weekday (0 is Sunday). */
export function zoneParts(ms, zone) {
  let shifted
  if (zone.fixed !== undefined) {
    shifted = new Date(Math.floor(ms / 1000) * 1000 + zone.fixed * MINUTE)
  } else {
    const parts = Object.fromEntries(
      formatOf(zone.id)
        .formatToParts(ms)
        .map((part) => [part.type, part.value]),
    )
    shifted = new Date(
      utc({
        year: parts.era === 'BC' ? 1 - Number(parts.year) : Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
        hour: Number(parts.hour),
        minute: Number(parts.minute),
        second: Number(parts.second),
      }),
    )
  }
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    weekday: shifted.getUTCDay(),
  }
}

/** How far a zone is from UTC at a moment, in minutes (east is positive). */
export function zoneOffset(ms, zone) {
  if (zone.fixed !== undefined) return zone.fixed
  return Math.round((utc(zoneParts(ms, zone)) - Math.floor(ms / 1000) * 1000) / MINUTE)
}

/**
 * The moment at which the clocks of a zone show a date and time. A time the
 * clocks skip in spring is read as the time they jump to; one that comes
 * twice in autumn is read as the first.
 */
export function zoneTimeToMs(wall, zone) {
  const naive = utc(wall)
  // The offsets a day before and a day after are the two the zone can have around this time.
  const candidates = [-DAY, DAY].map((shift) => naive - zoneOffset(naive + shift, zone) * MINUTE)
  const right = candidates.filter((ms) => zoneOffset(ms, zone) * MINUTE === naive - ms)
  return right.length > 0 ? Math.min(...right) : candidates[0]
}

const two = (n) => String(n).padStart(2, '0')
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "14:30" */
export const clockTime = ({ hour, minute }) => `${two(hour)}:${two(minute)}`

/** "Sat 31 Jan 2026, 14:30" in a zone, or "…, 2:30 PM" with `twelve`. */
export function zoneStamp(ms, zone, twelve = false) {
  const parts = zoneParts(ms, zone)
  const time = twelve ? standardTime({ ...parts, seconds: false }) : clockTime(parts)
  return `${WEEKDAYS[parts.weekday]} ${parts.day} ${MONTHS[parts.month - 1]} ${parts.year}, ${time}`
}

/** The zones of a list of places, one on each line. */
export const findZones = (text) =>
  text
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim() !== '')
    .map(findZone)

/** How far one clock is from another, in words: "6 hours ahead", "5 hours 30 minutes behind". */
export function clockGap(minutes) {
  if (minutes === 0) return 'the same time'
  const size = Math.abs(minutes)
  const hours = Math.floor(size / 60)
  const parts = [
    hours > 0 && `${hours} hour${hours === 1 ? '' : 's'}`,
    size % 60 > 0 && `${size % 60} minutes`,
  ]
  return `${parts.filter(Boolean).join(' ')} ${minutes > 0 ? 'ahead' : 'behind'}`
}

/** "Zagreb (UTC+1)": a zone with its offset at a moment. A plain offset is its own name. */
export function zoneLabel(ms, zone) {
  const offset = offsetLabel(zoneOffset(ms, zone))
  return zone.city === offset ? offset : `${zone.city} (${offset})`
}

/** A "2026-01-31T14:30" value of a date-and-time input as its parts, or null when it is not one. */
export function readWallTime(text) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text.trim())
  if (!parts) return null
  const [year, month, day, hour, minute, second] = parts.slice(1).map((part) => Number(part ?? 0))
  return { year, month, day, hour, minute, second }
}

/** The date and time a moment has in UTC, as the parts a clock shows. */
function wallOf(ms) {
  const read = new Date(ms)
  return {
    year: read.getUTCFullYear(),
    month: read.getUTCMonth() + 1,
    day: read.getUTCDate(),
    hour: read.getUTCHours(),
    minute: read.getUTCMinutes(),
    second: read.getUTCSeconds(),
  }
}

const HAS_ZONE = /(Z|UTC?|GMT|[+-]\d{2}:?\d{2})$/i

/**
 * Reads a written date (see readMoment). One that names no zone of its own is
 * taken as the clock time in `zone`.
 */
export function readMomentIn(text, zone) {
  const ms = readMoment(text)
  if (HAS_ZONE.test(text.trim())) return ms
  return zoneTimeToMs(wallOf(ms), zone) + new Date(ms).getUTCMilliseconds()
}

const CLOCK_UNITS = ['second', 'minute', 'hour']

/**
 * A moment moved by the steps of readRelative, the way people in the zone
 * count: days, weeks, months and years keep the time on the clock, also
 * across a clock change; hours, minutes and seconds are fixed lengths.
 */
export function shiftMomentIn(ms, steps, zone) {
  const onClock = (wanted) => steps.filter(([, unit]) => CLOCK_UNITS.includes(unit) === wanted)
  const whole = Math.floor(ms / 1000) * 1000
  const moved = shiftMoment(utc(zoneParts(ms, zone)), onClock(false))
  return shiftMoment(zoneTimeToMs(wallOf(moved), zone) + (ms - whole), onClock(true))
}

/** Writes a moment as text (see formatMoment) for a zone: UTC ends in Z, others in their offset. */
export const formatMomentIn = (ms, zone, format = 'iso') =>
  formatMoment(ms, { format, offset: zone.id === 'UTC' ? null : zoneOffset(ms, zone) })

/** The option every tool that writes for a time zone shares. */
export const ZONE_FIELD = {
  id: 'zone',
  type: 'text',
  label: 'Time zone (a city, a zone or an offset; empty: yours)',
  default: 'UTC',
  placeholder: 'Zagreb, New York, UTC+2',
}
