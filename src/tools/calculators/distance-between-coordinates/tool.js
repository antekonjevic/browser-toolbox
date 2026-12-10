// The distance over the globe between two places.
import { bearing, compassPoint, distance, midpoint, readPlace } from '#lib/geo/coordinates.js'

export const inputs = [
  {
    id: 'from',
    type: 'text',
    label: 'From (latitude, longitude)',
    default: '51.5074, -0.1278',
    placeholder: '51.5074, -0.1278',
  },
  {
    id: 'to',
    type: 'text',
    label: 'To (latitude, longitude)',
    default: '40.7128, -74.0060',
    placeholder: `40\u{b0}42'46"N 74\u{b0}0'22"W`,
  },
]

export const outputs = [
  { id: 'km', label: 'Distance', decimals: 2, suffix: ' km' },
  { id: 'miles', label: 'In miles', decimals: 2, suffix: ' mi' },
  { id: 'nautical', label: 'In nautical miles', decimals: 2, suffix: ' nmi' },
  { id: 'bearing', label: 'Setting out toward' },
  { id: 'middle', label: 'Halfway point' },
]

export function calculate({ from, to }) {
  const start = readPlace(from, 'The start')
  const end = readPlace(to, 'The destination')
  const km = distance(start, end)
  const heading = bearing(start, end)
  const middle = midpoint(start, end)
  return {
    km,
    miles: km / 1.609344,
    nautical: km / 1.852,
    // Two places on top of each other have no direction between them.
    bearing:
      km === 0
        ? 'Nowhere: the places are the same'
        : `${heading.toFixed(1)}\u{b0} (${compassPoint(heading)})`,
    middle: `${middle.lat.toFixed(4)}, ${middle.lon.toFixed(4)}`,
  }
}

export const examples = [
  {
    values: { from: '51.5074, -0.1278', to: '40.7128, -74.0060' },
    results: {
      km: 5570.229873656523,
      miles: 3461.1803776299676,
      nautical: 3007.6835170931545,
      bearing: '288.3° (WNW)',
      middle: '52.3684, -41.2903',
    },
  },
  {
    values: { from: `48\u{b0}51'24"N 2\u{b0}21'8"E`, to: `35\u{b0}40'34"N 139\u{b0}39'1"E` },
    results: {
      km: 9711.739099150533,
      miles: 6034.594902737098,
      nautical: 5243.919599973289,
      bearing: '33.5° (NNE)',
      middle: '67.4718, 86.0366',
    },
  },
  {
    values: { from: '-33.8688, 151.2093', to: '-36.8485, 174.7633' },
    results: {
      km: 2155.901303831338,
      miles: 1339.614963507701,
      nautical: 1164.0935765827958,
      bearing: '105.6° (ESE)',
      middle: '-35.9357, 162.7658',
    },
  },
  {
    values: { from: '0, 0', to: '0, 0' },
    results: {
      km: 0,
      miles: 0,
      nautical: 0,
      bearing: 'Nowhere: the places are the same',
      middle: '0.0000, 0.0000',
    },
  },
  {
    values: { from: '90, 0', to: '-90, 0' },
    results: {
      km: 20015.114442035923,
      miles: 12436.815523614543,
      nautical: 10807.297214922204,
      bearing: '180.0° (S)',
      middle: '0.0000, 0.0000',
    },
  },
]

export const invalid = [
  { values: { from: '' } },
  { values: { to: 'New York' } },
  { values: { from: '95, 0' } },
  { values: { to: '51.5' } },
]
