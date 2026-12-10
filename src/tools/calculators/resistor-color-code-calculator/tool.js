// The value of a resistor from its colored bands (IEC 60062).
import { ToolError } from '#toolkit/tool-error.js'

// Each color: its digit, its power of ten as a multiplier, its tolerance in
// percent and its temperature coefficient in ppm/K, where the standard gives
// one; `paint` is how the picture draws it.
export const COLORS = [
  { id: 'black', label: 'Black', digit: 0, power: 0, tempco: 250, paint: '#1a1a1a' },
  { id: 'brown', label: 'Brown', digit: 1, power: 1, tolerance: 1, tempco: 100, paint: '#7b4a1e' },
  { id: 'red', label: 'Red', digit: 2, power: 2, tolerance: 2, tempco: 50, paint: '#d62828' },
  {
    id: 'orange',
    label: 'Orange',
    digit: 3,
    power: 3,
    tolerance: 0.05,
    tempco: 15,
    paint: '#f77f00',
  },
  {
    id: 'yellow',
    label: 'Yellow',
    digit: 4,
    power: 4,
    tolerance: 0.02,
    tempco: 25,
    paint: '#ffd60a',
  },
  { id: 'green', label: 'Green', digit: 5, power: 5, tolerance: 0.5, tempco: 20, paint: '#2a9d3c' },
  { id: 'blue', label: 'Blue', digit: 6, power: 6, tolerance: 0.25, tempco: 10, paint: '#1d5fd1' },
  {
    id: 'violet',
    label: 'Violet',
    digit: 7,
    power: 7,
    tolerance: 0.1,
    tempco: 5,
    paint: '#8338ec',
  },
  { id: 'grey', label: 'Gray', digit: 8, power: 8, tolerance: 0.01, tempco: 1, paint: '#8d99ae' },
  { id: 'white', label: 'White', digit: 9, power: 9, paint: '#fafafa' },
  { id: 'gold', label: 'Gold', power: -1, tolerance: 5, paint: '#c9a227' },
  { id: 'silver', label: 'Silver', power: -2, tolerance: 10, paint: '#c0c0c0' },
]
const BY_ID = Object.fromEntries(COLORS.map((color) => [color.id, color]))

/** The colors that carry a meaning of this kind, as the choices of a list. */
const choices = (key, describe) =>
  COLORS.filter((color) => color[key] !== undefined).map((color) => ({
    value: color.id,
    label: `${color.label} (${describe(color)})`,
  }))

const UNITS = [
  [1e9, 'G\u{3a9}'],
  [1e6, 'M\u{3a9}'],
  [1e3, 'k\u{3a9}'],
  [1, '\u{3a9}'],
]

/** 4700 → "4.7 kΩ". Six digits are more than any resistor has. */
export function ohmsText(ohms) {
  const [size, unit] = UNITS.find(([limit]) => ohms >= limit) ?? UNITS.at(-1)
  return `${Number((ohms / size).toPrecision(6))} ${unit}`
}

const manyBands = (values) => values.bands !== '4'

export const fields = [
  {
    id: 'bands',
    type: 'segmented',
    label: 'Bands',
    data: [
      { value: '4', label: '4' },
      { value: '5', label: '5' },
      { value: '6', label: '6' },
    ],
    default: '4',
  },
  {
    id: 'first',
    type: 'select',
    label: 'Band 1',
    data: choices('digit', (color) => color.digit),
    default: 'yellow',
  },
  {
    id: 'second',
    type: 'select',
    label: 'Band 2',
    data: choices('digit', (color) => color.digit),
    default: 'violet',
  },
  {
    id: 'third',
    type: 'select',
    label: 'Band 3',
    data: choices('digit', (color) => color.digit),
    default: 'black',
    show: manyBands,
  },
  {
    id: 'multiplier',
    type: 'select',
    label: 'Multiplier',
    data: choices('power', (color) => `\u{d7}${ohmsText(10 ** color.power)}`),
    default: 'red',
  },
  {
    id: 'tolerance',
    type: 'select',
    label: 'Tolerance',
    data: choices('tolerance', (color) => `\u{b1}${color.tolerance}%`),
    default: 'gold',
  },
  {
    id: 'tempco',
    type: 'select',
    label: 'Temperature coefficient',
    data: choices('tempco', (color) => `${color.tempco} ppm/K`),
    default: 'brown',
    show: (values) => values.bands === '6',
  },
]

export const outputs = [
  { id: 'resistance', label: 'Resistance' },
  { id: 'tolerance', label: 'Tolerance' },
  { id: 'range', label: 'Real value between' },
  { id: 'ohms', label: 'In ohms', significant: 6 },
  { id: 'tempco', label: 'Temperature coefficient' },
]

export function build({ bands, first, second, third, multiplier, tolerance, tempco }) {
  const digits = [first, second, ...(bands === '4' ? [] : [third])]
  if (BY_ID[first].digit === 0) {
    throw new ToolError('The first band is never black: a value does not start with 0.')
  }
  const number = Number(digits.map((id) => BY_ID[id].digit).join(''))
  // Whole steps of a hundredth of an ohm, so that 47 × 0.1 is 4.7 and not 4.7000000000000001.
  const ohms = (number * 10 ** (BY_ID[multiplier].power + 2)) / 100
  const percent = BY_ID[tolerance].tolerance
  const colors = [...digits, multiplier, tolerance, ...(bands === '6' ? [tempco] : [])]
  return {
    resistance: ohmsText(ohms),
    tolerance: `\u{b1}${percent}%`,
    range: `${ohmsText(ohms * (1 - percent / 100))} and ${ohmsText(ohms * (1 + percent / 100))}`,
    ohms,
    tempco: bands === '6' ? `${BY_ID[tempco].tempco} ppm/K` : 'Not marked',
    // For the picture: the bands from left to right.
    stripes: colors.map((id) => ({ paint: BY_ID[id].paint, label: BY_ID[id].label })),
  }
}

export const examples = [
  {
    values: { bands: '4', first: 'yellow', second: 'violet', multiplier: 'red', tolerance: 'gold' },
    output: {
      resistance: '4.7 kΩ',
      tolerance: '±5%',
      range: '4.465 kΩ and 4.935 kΩ',
      ohms: 4700,
      tempco: 'Not marked',
      stripes: [
        { paint: '#ffd60a', label: 'Yellow' },
        { paint: '#8338ec', label: 'Violet' },
        { paint: '#d62828', label: 'Red' },
        { paint: '#c9a227', label: 'Gold' },
      ],
    },
  },
  {
    values: {
      bands: '5',
      first: 'brown',
      second: 'black',
      third: 'black',
      multiplier: 'brown',
      tolerance: 'brown',
    },
    output: {
      resistance: '1 kΩ',
      tolerance: '±1%',
      range: '990 Ω and 1.01 kΩ',
      ohms: 1000,
      tempco: 'Not marked',
      stripes: [
        { paint: '#7b4a1e', label: 'Brown' },
        { paint: '#1a1a1a', label: 'Black' },
        { paint: '#1a1a1a', label: 'Black' },
        { paint: '#7b4a1e', label: 'Brown' },
        { paint: '#7b4a1e', label: 'Brown' },
      ],
    },
  },
  {
    values: {
      bands: '6',
      first: 'red',
      second: 'yellow',
      third: 'white',
      multiplier: 'orange',
      tolerance: 'violet',
      tempco: 'red',
    },
    output: {
      resistance: '249 kΩ',
      tolerance: '±0.1%',
      range: '248.751 kΩ and 249.249 kΩ',
      ohms: 249000,
      tempco: '50 ppm/K',
      stripes: [
        { paint: '#d62828', label: 'Red' },
        { paint: '#ffd60a', label: 'Yellow' },
        { paint: '#fafafa', label: 'White' },
        { paint: '#f77f00', label: 'Orange' },
        { paint: '#8338ec', label: 'Violet' },
        { paint: '#d62828', label: 'Red' },
      ],
    },
  },
  {
    values: { bands: '4', first: 'green', second: 'blue', multiplier: 'gold', tolerance: 'silver' },
    output: {
      resistance: '5.6 Ω',
      tolerance: '±10%',
      range: '5.04 Ω and 6.16 Ω',
      ohms: 5.6,
      tempco: 'Not marked',
      stripes: [
        { paint: '#2a9d3c', label: 'Green' },
        { paint: '#1d5fd1', label: 'Blue' },
        { paint: '#c9a227', label: 'Gold' },
        { paint: '#c0c0c0', label: 'Silver' },
      ],
    },
  },
  {
    values: { bands: '4', first: 'brown', second: 'black', multiplier: 'silver', tolerance: 'red' },
    output: {
      resistance: '0.1 Ω',
      tolerance: '±2%',
      range: '0.098 Ω and 0.102 Ω',
      ohms: 0.1,
      tempco: 'Not marked',
      stripes: [
        { paint: '#7b4a1e', label: 'Brown' },
        { paint: '#1a1a1a', label: 'Black' },
        { paint: '#c0c0c0', label: 'Silver' },
        { paint: '#d62828', label: 'Red' },
      ],
    },
  },
  {
    values: { bands: '4', first: 'white', second: 'white', multiplier: 'white', tolerance: 'grey' },
    output: {
      resistance: '99 GΩ',
      tolerance: '±0.01%',
      range: '98.9901 GΩ and 99.0099 GΩ',
      ohms: 99000000000,
      tempco: 'Not marked',
      stripes: [
        { paint: '#fafafa', label: 'White' },
        { paint: '#fafafa', label: 'White' },
        { paint: '#fafafa', label: 'White' },
        { paint: '#8d99ae', label: 'Gray' },
      ],
    },
  },
]

export const invalid = [{ values: { first: 'black' } }]
