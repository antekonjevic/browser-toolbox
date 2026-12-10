// Frequencies, and the time one cycle takes.
import { unitConverter } from '#lib/units/convert.js'
import { FREQUENCY, aboveZero } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(FREQUENCY, {
  value: 50,
  unit: 'hz',
  check: aboveZero,
})

export const examples = [
  {
    values: { value: 50, unit: 'hz' },
    results: {
      hz: 50,
      khz: 0.05,
      mhz: 0.00005,
      ghz: 5e-8,
      rpm: 3000,
      rads: 314.159265358979,
      s: 0.02,
      ms: 20,
      us: 20000,
    },
  },
  {
    values: { value: 3000, unit: 'rpm' },
    results: {
      hz: 50,
      khz: 0.05,
      mhz: 0.00005,
      ghz: 5e-8,
      rpm: 3000,
      rads: 314.159265358979,
      s: 0.02,
      ms: 20,
      us: 20000,
    },
  },
  {
    values: { value: 20, unit: 'ms' },
    results: {
      hz: 50,
      khz: 0.05,
      mhz: 0.00005,
      ghz: 5e-8,
      rpm: 3000,
      rads: 314.159265358979,
      s: 0.02,
      ms: 20,
      us: 20000,
    },
  },
  {
    values: { value: 2.4, unit: 'ghz' },
    results: {
      hz: 2400000000,
      khz: 2400000,
      mhz: 2400,
      ghz: 2.4,
      rpm: 144000000000,
      rads: 15079644737.231,
      s: 4.16666666666667e-10,
      ms: 4.16666666666667e-7,
      us: 0.000416666666666667,
    },
  },
]

export const invalid = [
  { values: { value: 0, unit: 'hz' } },
  { values: { value: -5, unit: 'hz' } },
  { values: { value: 0, unit: 'ms' } },
]
