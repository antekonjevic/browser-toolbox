// The voltage lost along a cable.
import { ToolError } from '#toolkit/tool-error.js'

// Resistivity at 20 °C in ohm meters.
const RESISTIVITY = { copper: 1.724e-8, aluminum: 2.826e-8 }
const METERS_PER_FOOT = 0.3048

/** The cross-section of an American wire gauge in mm². 1/0 to 4/0 are gauges 0 to -3. */
function gaugeArea(gauge) {
  const diameter = 0.127 * 92 ** ((36 - gauge) / 39)
  return (Math.PI / 4) * diameter ** 2
}

const GAUGES = [18, 16, 14, 12, 10, 8, 6, 4, 3, 2, 1, 0, -1, -2, -3]
const gaugeName = (gauge) => (gauge > 0 ? `${gauge} AWG` : `${1 - gauge}/0 AWG`)
const METRIC = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240]

// A wire size is "awg:12" or "mm:2.5".
const SIZES = [
  ...GAUGES.map((gauge) => ({
    value: `awg:${gauge}`,
    label: `${gaugeName(gauge)} (${gaugeArea(gauge).toFixed(gauge > 5 ? 2 : 1)} mm\u{b2})`,
  })),
  ...METRIC.map((area) => ({ value: `mm:${area}`, label: `${area} mm\u{b2}` })),
]

export const inputs = [
  {
    id: 'system',
    type: 'select',
    label: 'Circuit',
    data: [
      { value: 'dc', label: 'DC' },
      { value: 'single', label: 'AC, single phase' },
      { value: 'three', label: 'AC, three phase' },
    ],
    default: 'dc',
  },
  { id: 'voltage', type: 'number', label: 'Voltage', default: 12, min: 0, suffix: ' V' },
  { id: 'current', type: 'number', label: 'Current', default: 10, min: 0, suffix: ' A' },
  { id: 'length', type: 'number', label: 'Cable length, one way', default: 5, min: 0 },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Length in',
    data: [
      { value: 'm', label: 'Meters' },
      { value: 'ft', label: 'Feet' },
    ],
    default: 'm',
  },
  { id: 'size', type: 'select', label: 'Wire size', data: SIZES, default: 'mm:2.5' },
  {
    id: 'metal',
    type: 'segmented',
    label: 'Conductor',
    data: [
      { value: 'copper', label: 'Copper' },
      { value: 'aluminum', label: 'Aluminum' },
    ],
    default: 'copper',
  },
]

export const outputs = [
  { id: 'drop', label: 'Voltage drop', decimals: 3, suffix: ' V' },
  { id: 'percent', label: 'Drop', decimals: 2, suffix: '%' },
  { id: 'load', label: 'Voltage at the load', decimals: 2, suffix: ' V' },
  { id: 'lost', label: 'Power lost in the cable', decimals: 2, suffix: ' W' },
  { id: 'resistance', label: 'Resistance of one wire', decimals: 4, suffix: ' \u{3a9}' },
  { id: 'verdict', label: 'Rule of thumb' },
]

/** What the usual limits say: 3% for one circuit, 5% from the supply to the last outlet. */
function verdict(percent) {
  if (percent <= 3) return 'Within 3%: fine'
  if (percent <= 5) return 'Between 3% and 5%: a thicker wire is better'
  return 'Above 5%: use a thicker wire'
}

export function calculate({ system, voltage, current, length, unit, size, metal }) {
  if (voltage <= 0) throw new ToolError('Enter a voltage above 0.')
  const [kind, number] = size.split(':')
  const area = kind === 'awg' ? gaugeArea(Number(number)) : Number(number)
  const meters = unit === 'm' ? length : length * METERS_PER_FOOT
  const resistance = (RESISTIVITY[metal] * meters) / (area * 1e-6)
  // Current flows out and back through two wires; three phases share theirs, which makes it the square root of 3.
  const wires = system === 'three' ? Math.sqrt(3) : 2
  const drop = wires * current * resistance
  const percent = (drop / voltage) * 100
  return {
    drop,
    percent,
    load: Math.max(0, voltage - drop),
    lost: (system === 'three' ? 3 : 2) * current ** 2 * resistance,
    resistance,
    verdict: drop >= voltage ? 'Nothing reaches the load' : verdict(percent),
  }
}

export const examples = [
  {
    values: {
      system: 'dc',
      voltage: 12,
      current: 10,
      length: 5,
      unit: 'm',
      size: 'mm:2.5',
      metal: 'copper',
    },
    results: {
      drop: 0.6896000000000001,
      percent: 5.746666666666667,
      load: 11.3104,
      lost: 6.896000000000001,
      resistance: 0.034480000000000004,
      verdict: 'Above 5%: use a thicker wire',
    },
  },
  {
    values: {
      system: 'single',
      voltage: 120,
      current: 15,
      length: 100,
      unit: 'ft',
      size: 'awg:12',
    },
    results: {
      drop: 4.7643814157853015,
      percent: 3.970317846487751,
      load: 115.2356185842147,
      lost: 71.46572123677952,
      resistance: 0.15881271385951004,
      verdict: 'Between 3% and 5%: a thicker wire is better',
    },
  },
  {
    values: {
      system: 'three',
      voltage: 400,
      current: 32,
      length: 60,
      size: 'mm:6',
      metal: 'aluminum',
    },
    results: {
      drop: 15.663281863006867,
      percent: 3.915820465751717,
      load: 384.3367181369931,
      lost: 868.1471999999999,
      resistance: 0.28259999999999996,
      verdict: 'Between 3% and 5%: a thicker wire is better',
    },
  },
  {
    values: { voltage: 12, current: 30, length: 20, size: 'awg:18' },
    results: {
      drop: 25.135872166848824,
      percent: 209.46560139040687,
      load: 0,
      lost: 754.0761650054648,
      resistance: 0.41893120278081375,
      verdict: 'Nothing reaches the load',
    },
  },
  {
    values: { system: 'single', voltage: 230, current: 16, length: 25, size: 'mm:2.5' },
    results: {
      drop: 5.516800000000001,
      percent: 2.3986086956521744,
      load: 224.4832,
      lost: 88.26880000000001,
      resistance: 0.17240000000000003,
      verdict: 'Within 3%: fine',
    },
  },
  {
    values: { voltage: 48, current: 100, length: 10, unit: 'ft', size: 'awg:-3' },
    results: {
      drop: 0.09801876851837908,
      percent: 0.2042057677466231,
      load: 47.90198123148162,
      lost: 9.801876851837907,
      resistance: 0.0004900938425918954,
      verdict: 'Within 3%: fine',
    },
  },
]

export const invalid = [{ values: { voltage: 0 } }, { values: { voltage: -12 } }]
