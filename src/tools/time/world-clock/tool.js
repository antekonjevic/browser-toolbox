// The time right now in a list of places.
import { standardTime } from '#lib/time/clock.js'
import {
  clockGap,
  findZone,
  localZone,
  offsetLabel,
  zoneOffset,
  zoneParts,
  zoneStamp,
} from '#lib/time/zones.js'

export const DEFAULT_PLACES = 'New York\nLondon\nTokyo\nSydney'

export const CLOCK_FIELD = {
  id: 'clock',
  type: 'segmented',
  label: 'Clock',
  data: [
    { value: '24', label: '24-hour' },
    { value: '12', label: '12-hour' },
  ],
  default: '24',
}

const two = (n) => String(n).padStart(2, '0')

/**
 * A clock for the computer's own zone and one for each place typed, at the
 * moment `ms`. Lines that are no place are listed in `unknown`, so that the
 * other clocks keep running while someone types.
 */
export function clocks(places, ms, twelve = false) {
  const home = localZone()
  const zones = [home]
  const unknown = []
  for (const line of places.split(/\r\n|\r|\n/)) {
    if (line.trim() === '') continue
    try {
      zones.push(findZone(line))
    } catch {
      unknown.push(line.trim())
    }
  }
  const rows = zones.map((zone, index) => {
    const parts = zoneParts(ms, zone)
    const offset = zoneOffset(ms, zone)
    return {
      place: zone.city,
      own: index === 0,
      time: twelve
        ? standardTime({ ...parts, seconds: true })
        : `${two(parts.hour)}:${two(parts.minute)}:${two(parts.second)}`,
      date: zoneStamp(ms, zone).split(',')[0],
      offset: offsetLabel(offset),
      gap: index === 0 ? 'your time' : clockGap(offset - zoneOffset(ms, home)),
    }
  })
  return { rows, unknown }
}
