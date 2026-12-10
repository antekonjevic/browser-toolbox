// Coordinates in decimal degrees as degrees, minutes and seconds.
import { readCoordinates, writeDms } from '#lib/geo/coordinates.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Decimal degrees'
export const outputLabel = 'Degrees, minutes and seconds'
export const inputHint =
  'A number or a latitude and longitude pair on each line, such as 48.8566, 2.3522. South and west are negative, or carry S and W.'

export const options = [
  {
    id: 'form',
    type: 'segmented',
    label: 'Written as',
    data: [
      { value: 'dms', label: `48\u{b0}51'24"` },
      { value: 'dm', label: `48\u{b0}51.4'` },
    ],
    default: 'dms',
  },
  { id: 'places', type: 'number', label: 'Decimals', default: 1, min: 0, max: 6, integer: true },
  {
    id: 'single',
    type: 'select',
    label: 'A number on its own is',
    data: [
      { value: 'angle', label: 'An angle (keeps its sign)' },
      { value: 'lat', label: 'A latitude (N or S)' },
      { value: 'lon', label: 'A longitude (E or W)' },
    ],
    default: 'angle',
  },
]

export const run = (input, { form, places, single }) =>
  eachLine(input, (line) => {
    const found = readCoordinates(line)
    const write = (degrees, axis) => writeDms(degrees, { axis, places, form })
    if ('lat' in found) return `${write(found.lat, 'lat')} ${write(found.lon, 'lon')}`
    // A letter in the input says more than the setting does.
    return write(found.degrees, found.axis ?? (single === 'angle' ? null : single))
  })

export const examples = [
  { input: '48.8566, 2.3522', output: '48\u{b0}51\'23.8"N 2\u{b0}21\'7.9"E' },
  {
    input: '40.7128, -74.0060\n-33.865 151.2094\n51.5074 N, 0.1278 W',
    output:
      '40\u{b0}42\'46.1"N 74\u{b0}0\'21.6"W\n33\u{b0}51\'54.0"S 151\u{b0}12\'33.8"E\n51\u{b0}30\'26.6"N 0\u{b0}7\'40.1"W',
  },
  {
    input: '48.8566\n-33.865\n12.5 W',
    options: { places: 0 },
    output: '48\u{b0}51\'24"\n-33\u{b0}51\'54"\n12\u{b0}30\'0"W',
  },
  {
    input: '48.8566\n-33.865',
    options: { single: 'lat', form: 'dm', places: 3 },
    output: "48\u{b0}51.396'N\n33\u{b0}51.900'S",
  },
  { input: '-0.1278', options: { single: 'lon' }, output: '0\u{b0}7\'40.1"W' },
]

export const invalid = ['north', '95, 10', '10, 200', '48.5, abc']
