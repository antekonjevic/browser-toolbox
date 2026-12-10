// Temperatures on the four scales.
import { unitConverter } from '#lib/units/convert.js'
import { TEMPERATURE, aboveAbsoluteZero } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(TEMPERATURE, {
  value: 100,
  unit: 'c',
  check: aboveAbsoluteZero,
})

export const examples = [
  { values: { value: 100, unit: 'c' }, results: { c: 100, f: 212, k: 373.15, r: 671.67 } },
  { values: { value: 98.6, unit: 'f' }, results: { c: 37, f: 98.6, k: 310.15, r: 558.27 } },
  { values: { value: -40, unit: 'c' }, results: { c: -40, f: -40, k: 233.15, r: 419.67 } },
  { values: { value: 0, unit: 'k' }, results: { c: -273.15, f: -459.67, k: 0, r: 0 } },
  { values: { value: 491.67, unit: 'r' }, results: { c: 0, f: 32, k: 273.15, r: 491.67 } },
]

export const invalid = [
  { values: { value: -300, unit: 'c' } },
  { values: { value: -1, unit: 'k' } },
  { values: { value: -500, unit: 'f' } },
]
