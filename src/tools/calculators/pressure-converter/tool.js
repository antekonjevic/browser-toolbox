// Pressures.
import { unitConverter } from '#lib/units/convert.js'
import { PRESSURE } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(PRESSURE, { unit: 'bar' })

export const examples = [
  {
    values: { value: 1, unit: 'bar' },
    results: {
      pa: 100000,
      kpa: 100,
      mpa: 0.1,
      bar: 1,
      mbar: 1000,
      psi: 14.5037737730209,
      atm: 0.986923266716013,
      mmhg: 750.06168270417,
      inhg: 29.5299801647123,
    },
  },
  {
    values: { value: 32, unit: 'psi' },
    results: {
      pa: 220632.233381388,
      kpa: 220.632233381388,
      mpa: 0.220632233381388,
      bar: 2.20632233381388,
      mbar: 2206.32233381388,
      psi: 32,
      atm: 2.17747084511609,
      mmhg: 1654.87784228823,
      inhg: 65.1526547544855,
    },
  },
  {
    values: { value: 1, unit: 'atm' },
    results: {
      pa: 101325,
      kpa: 101.325,
      mpa: 0.101325,
      bar: 1.01325,
      mbar: 1013.25,
      psi: 14.6959487755135,
      atm: 1,
      mmhg: 760,
      inhg: 29.9212524018948,
    },
  },
  {
    values: { value: 29.92, unit: 'inhg' },
    results: {
      pa: 101320.75888,
      kpa: 101.32075888,
      mpa: 0.10132075888,
      bar: 1.0132075888,
      mbar: 1013.2075888,
      psi: 14.6953336530632,
      atm: 0.999958143399951,
      mmhg: 759.968188983963,
      inhg: 29.92,
    },
  },
]
