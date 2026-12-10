// Voltage, current, resistance and power: any two give the other two.
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

// What each choice of known values shows: the letters of the two fields.
const known = (letters) => (values) => values.known.includes(letters)

export const inputs = [
  {
    id: 'known',
    type: 'select',
    label: 'Known values',
    data: [
      { value: 'vi', label: 'Voltage and current' },
      { value: 'vr', label: 'Voltage and resistance' },
      { value: 'ir', label: 'Current and resistance' },
      { value: 'vp', label: 'Voltage and power' },
      { value: 'ip', label: 'Current and power' },
      { value: 'rp', label: 'Resistance and power' },
    ],
    default: 'vr',
  },
  { id: 'v', type: 'number', label: 'Voltage', default: 12, suffix: ' V', show: known('v') },
  { id: 'i', type: 'number', label: 'Current', default: 2, suffix: ' A', show: known('i') },
  {
    id: 'r',
    type: 'number',
    label: 'Resistance',
    default: 6,
    suffix: ' \u{3a9}',
    show: known('r'),
  },
  { id: 'p', type: 'number', label: 'Power', default: 24, suffix: ' W', show: known('p') },
]

export const outputs = [
  { id: 'voltage', label: 'Voltage', significant: 6, suffix: ' V' },
  { id: 'current', label: 'Current', significant: 6, suffix: ' A' },
  { id: 'resistance', label: 'Resistance', significant: 6, suffix: ' \u{3a9}' },
  { id: 'power', label: 'Power', significant: 6, suffix: ' W' },
]

const NAMES = { v: 'voltage', i: 'current', r: 'resistance', p: 'power' }

// V = I × R and P = V × I, turned round for each pair of known values.
const SOLVE = {
  vi: ({ v, i }) => ({ v, i, r: v / i, p: v * i }),
  vr: ({ v, r }) => ({ v, r, i: v / r, p: (v * v) / r }),
  ir: ({ i, r }) => ({ i, r, v: i * r, p: i * i * r }),
  vp: ({ v, p }) => ({ v, p, i: p / v, r: (v * v) / p }),
  ip: ({ i, p }) => ({ i, p, v: p / i, r: p / (i * i) }),
  rp: ({ r, p }) => ({ r, p, v: Math.sqrt(p * r), i: Math.sqrt(p / r) }),
}

export function calculate(values) {
  for (const letter of values.known) {
    if (!(values[letter] > 0)) throw new ToolError(`Enter a ${NAMES[letter]} above 0.`)
  }
  const { v, i, r, p } = SOLVE[values.known](values)
  return { voltage: finite(v), current: finite(i), resistance: finite(r), power: finite(p) }
}

export const examples = [
  {
    values: { known: 'vr', v: 12, r: 6 },
    results: { voltage: 12, current: 2, resistance: 6, power: 24 },
  },
  {
    values: { known: 'vi', v: 230, i: 10 },
    results: { voltage: 230, current: 10, resistance: 23, power: 2300 },
  },
  {
    values: { known: 'ir', i: 0.02, r: 470 },
    results: { voltage: 9.4, current: 0.02, resistance: 470, power: 0.188 },
  },
  {
    values: { known: 'vp', v: 120, p: 60 },
    results: { voltage: 120, current: 0.5, resistance: 240, power: 60 },
  },
  {
    values: { known: 'ip', i: 3, p: 36 },
    results: { voltage: 12, current: 3, resistance: 4, power: 36 },
  },
  {
    values: { known: 'rp', r: 8, p: 50 },
    results: { voltage: 20, current: 2.5, resistance: 8, power: 50 },
  },
]

export const invalid = [
  { values: { known: 'vr', r: 0 } },
  { values: { known: 'vi', v: -12 } },
  { values: { known: 'rp', p: 0 } },
  { values: { known: 'ip', i: 0 } },
]
