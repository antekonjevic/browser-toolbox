// Fuel use per distance, and distance per fuel.
import { unitConverter } from '#lib/units/convert.js'
import { FUEL_ECONOMY, aboveZero } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(FUEL_ECONOMY, {
  value: 30,
  unit: 'mpg',
  check: aboveZero,
})

export const examples = [
  {
    values: { value: 30, unit: 'mpg' },
    results: {
      l100: 7.84048611111111,
      kml: 12.7543112229082,
      mpg: 30,
      mpguk: 36.0284977651457,
      gal100: 3.33333333333333,
    },
  },
  {
    values: { value: 8, unit: 'l100' },
    results: {
      l100: 8,
      kml: 12.5,
      mpg: 29.4018229166667,
      mpguk: 35.3101170414778,
      gal100: 3.40114965944218,
    },
  },
  {
    values: { value: 50, unit: 'mpguk' },
    results: {
      l100: 5.64961872663644,
      kml: 17.7003094967324,
      mpg: 41.6337092314494,
      mpguk: 50,
      gal100: 2.40189985100971,
    },
  },
  {
    values: { value: 15, unit: 'kml' },
    results: {
      l100: 6.66666666666667,
      kml: 15,
      mpg: 35.2821875,
      mpguk: 42.3721404497733,
      gal100: 2.83429138286848,
    },
  },
]

export const invalid = [
  { values: { value: 0, unit: 'mpg' } },
  { values: { value: -3, unit: 'l100' } },
  { values: { value: 0, unit: 'l100' } },
]
