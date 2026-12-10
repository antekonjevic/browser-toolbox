// Places on the globe: coordinates in decimal degrees and in degrees, minutes
// and seconds, and the great-circle distance between two places.
import { ToolError } from '#toolkit/tool-error.js'

// Each letter's axis and sign.
const LETTERS = { N: ['lat', 1], S: ['lat', -1], E: ['lon', 1], W: ['lon', -1] }
const LIMITS = { lat: 90, lon: 180 }
const NUMBER = String.raw`(\d+(?:\.\d+)?)`
// Degrees, then minutes, then seconds, each with its sign, a colon or a space after it.
const PARTS = new RegExp(
  String.raw`^([+-]?)${NUMBER}\s*(?:\u{b0}|:|\s|$)\s*(?:${NUMBER}\s*(?:'|:|\s|$)\s*)?(?:${NUMBER}\s*"?)?$`,
  'u',
)
const EXAMPLE = `48\u{b0}51'24"N or 48.8566`

/** The signs people type or paste for degrees, minutes and seconds, as the plain ones. */
function plainSigns(text) {
  return text
    .trim()
    .toUpperCase()
    .replace(/[\u{ba}\u{2da}\u{2070}]/gu, '\u{b0}')
    .replace(/[\u{2033}\u{201c}\u{201d}]|''|\u{2032}\u{2032}|\u{2019}\u{2019}/gu, '"')
    .replace(/[\u{2032}\u{2018}\u{2019}\u{60}\u{b4}]/gu, "'")
    .replace(/\u{2212}/gu, '-')
}

/**
 * One angle, in decimal degrees or in degrees, minutes and seconds, with or
 * without the letter of a hemisphere: "48°51'24\"N", "48 51.4 N", "W 2.3522",
 * "-33:51:54". Returns `{ degrees, axis }` with axis 'lat', 'lon' or null.
 */
export function readAngle(text) {
  const problem = (why) =>
    new ToolError(
      `\u{201c}${text.trim()}\u{201d} is not a coordinate${why}. Write it as ${EXAMPLE}.`,
    )
  const plain = plainSigns(text)
  const lettered = /^([NSEW])\s*(.*)$/.exec(plain) ?? /^(.*?)\s*([NSEW])$/.exec(plain)
  const letter = lettered?.find((part, index) => index > 0 && /^[NSEW]$/.test(part))
  const parts = PARTS.exec(lettered ? lettered.find((part, i) => i > 0 && part !== letter) : plain)
  if (!parts) throw problem('')
  const [, sign, degrees, minutes, seconds] = parts
  // Only the last part given may have decimals: 48.5° 30' says the half degree twice.
  const given = [degrees, minutes, seconds].filter((part) => part !== undefined)
  if (given.slice(0, -1).some((part) => part.includes('.'))) {
    throw problem(': only the last part can have decimals')
  }
  if (Number(minutes ?? 0) >= 60 || Number(seconds ?? 0) >= 60) {
    throw problem(': minutes and seconds stop at 59')
  }
  if (sign === '-' && letter) throw problem(': it has both a minus sign and a letter')
  const [axis, direction] = letter ? LETTERS[letter] : [null, sign === '-' ? -1 : 1]
  const size = Number(degrees) + Number(minutes ?? 0) / 60 + Number(seconds ?? 0) / 3600
  if (size > (LIMITS[axis] ?? 360)) {
    throw problem(
      axis ? `: a ${axis === 'lat' ? 'latitude' : 'longitude'} stops at ${LIMITS[axis]}\u{b0}` : '',
    )
  }
  return { degrees: direction * size, axis }
}

/** The two halves of a pair of coordinates, or null when the text is one angle. */
function splitPair(text) {
  const plain = plainSigns(text)
  const halves =
    /^([^,;]+)[,;]([^,;]+)$/.exec(plain) ??
    // The letter closes a coordinate, or opens it.
    /^(.*?[NSEW])\s+(.*[NSEW])$/.exec(plain) ??
    /^(.*?[NSEW])(\d.*[NSEW])$/.exec(plain) ??
    /^([NSEW].*?)\s*([NSEW].*)$/.exec(plain) ??
    // Two plain numbers.
    /^([+-]?[\d.]+\u{b0}?)\s+([+-]?[\d.]+\u{b0}?)$/u.exec(plain)
  return halves ? [halves[1], halves[2]] : null
}

/**
 * A place: a latitude and a longitude, in either writing, with a comma, a
 * space or the letters between them. Without letters the latitude comes
 * first. Returns `{ lat, lon }` in decimal degrees.
 */
export function readPlace(text, name = 'That') {
  const halves = splitPair(text)
  if (!halves) {
    throw new ToolError(
      `${name} is not a latitude and a longitude. Write them as 48.8566, 2.3522 or 48\u{b0}51'24"N 2\u{b0}21'8"E.`,
    )
  }
  let [first, second] = halves.map(readAngle)
  if (first.axis === 'lon' || second.axis === 'lat') [first, second] = [second, first]
  if (first.axis === 'lon' || second.axis === 'lat') {
    throw new ToolError(`${name} needs one latitude (N or S) and one longitude (E or W).`)
  }
  if (Math.abs(first.degrees) > 90 || Math.abs(second.degrees) > 180) {
    throw new ToolError(
      `${name} is off the globe: a latitude stops at 90\u{b0} and a longitude at 180\u{b0}.`,
    )
  }
  return { lat: first.degrees, lon: second.degrees }
}

/** What a line holds: a place (`{ lat, lon }`) or one angle (`{ degrees, axis }`). */
export function readCoordinates(text) {
  return splitPair(text) ? readPlace(text, `\u{201c}${text.trim()}\u{201d}`) : readAngle(text)
}

/**
 * An angle in degrees, minutes and seconds: 48°51'23.8"N. `axis` chooses the
 * letters (without it the sign stays in front), `places` the decimals of the
 * last part, and `form` is 'dms' or 'dm' (degrees and decimal minutes).
 */
export function writeDms(degrees, { axis = null, places = 1, form = 'dms' } = {}) {
  const perDegree = form === 'dms' ? 3600 : 60
  const scale = 10 ** places
  // Counted in whole steps of the last decimal, so that 59.96" becomes the next minute and not 60.0".
  const steps = Math.round(Math.abs(degrees) * perDegree * scale)
  const whole = Math.floor(steps / (perDegree * scale))
  const rest = steps - whole * perDegree * scale
  const last = (count) => (count / scale).toFixed(places)
  const size =
    form === 'dms'
      ? `${whole}\u{b0}${Math.floor(rest / (60 * scale))}'${last(rest % (60 * scale))}"`
      : `${whole}\u{b0}${last(rest)}'`
  const negative = degrees < 0 && steps > 0
  if (!axis) return `${negative ? '-' : ''}${size}`
  return size + (axis === 'lat' ? (negative ? 'S' : 'N') : negative ? 'W' : 'E')
}

// The mean radius of the Earth (IUGG), in kilometers.
export const EARTH_RADIUS = 6371.0088
const radians = (degrees) => (degrees * Math.PI) / 180
const toDegrees = (angle) => (angle * 180) / Math.PI

/** The great-circle distance between two places in kilometers, by the haversine formula. */
export function distance(from, to) {
  const [lat1, lat2] = [radians(from.lat), radians(to.lat)]
  const half =
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(radians(to.lon - from.lon) / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(half)))
}

/** The compass direction to set out in, in degrees clockwise from north (0 to 360). */
export function bearing(from, to) {
  const [lat1, lat2] = [radians(from.lat), radians(to.lat)]
  const across = radians(to.lon - from.lon)
  const angle = Math.atan2(
    Math.sin(across) * Math.cos(lat2),
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(across),
  )
  return (toDegrees(angle) + 360) % 360
}

const POINTS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
]

/** The nearest of the sixteen points of the compass. */
export const compassPoint = (degrees) => POINTS[Math.round(degrees / 22.5) % 16]

/** The place halfway along the great circle between two places. */
export function midpoint(from, to) {
  const [lat1, lat2] = [radians(from.lat), radians(to.lat)]
  const across = radians(to.lon - from.lon)
  const x = Math.cos(lat2) * Math.cos(across)
  const y = Math.cos(lat2) * Math.sin(across)
  const lat = Math.atan2(Math.sin(lat1) + Math.sin(lat2), Math.hypot(Math.cos(lat1) + x, y))
  const lon = from.lon + toDegrees(Math.atan2(y, Math.cos(lat1) + x))
  return { lat: toDegrees(lat), lon: ((lon + 540) % 360) - 180 }
}
