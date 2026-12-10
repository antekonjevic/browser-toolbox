// Coordinates in degrees, minutes and seconds as decimal degrees.
import { readCoordinates } from '#lib/geo/coordinates.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Degrees, minutes and seconds'
export const outputLabel = 'Decimal degrees'
export const inputHint =
  "A coordinate or a latitude and longitude pair on each line, such as 48\u{b0}51'24\"N 2\u{b0}21'8\"E, 48 51 24 N or 48\u{b0}51.4'. South and west are S and W, or a minus sign."

export const options = [
  { id: 'places', type: 'number', label: 'Decimals', default: 6, min: 0, max: 10, integer: true },
]

export const run = (input, { places }) =>
  eachLine(input, (line) => {
    const found = readCoordinates(line)
    // Six decimals are about a tenth of a meter on the ground.
    const write = (degrees) => degrees.toFixed(places).replace(/^-(0(\.0*)?)$/, '$1')
    return 'lat' in found ? `${write(found.lat)}, ${write(found.lon)}` : write(found.degrees)
  })

export const examples = [
  { input: '48\u{b0}51\'24"N 2\u{b0}21\'8"E', output: '48.856667, 2.352222' },
  {
    input:
      "40\u{b0}42'46\"N 74\u{b0}0'22\"W\n33\u{b0}51'54\"S, 151\u{b0}12'34\"E\n51\u{b0}30.4'N 0\u{b0}7.7'W",
    output: '40.712778, -74.006111\n-33.865000, 151.209444\n51.506667, -0.128333',
  },
  {
    input: '48\u{b0}51\'24"\n33 51 54 S\n-74:00:22\n0\u{b0}0\'1"W',
    options: { places: 4 },
    output: '48.8567\n-33.8650\n-74.0061\n-0.0003',
  },
  { input: '0\u{b0}0\'0.1"S', options: { places: 2 }, output: '0.00' },
]

export const invalid = ['north', '48 60 0 N', '91\u{b0}0\'0"N 0\u{b0}0\'0"E', '48 N, 49 N']
