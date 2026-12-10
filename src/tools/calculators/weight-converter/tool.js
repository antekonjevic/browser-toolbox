// Weights (masses), metric and imperial.
import { unitConverter } from '#lib/units/convert.js'
import { WEIGHT } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(WEIGHT, { unit: 'kg' })

export const examples = [
  {
    values: { value: 1, unit: 'kg' },
    results: {
      mg: 1000000,
      g: 1000,
      kg: 1,
      t: 0.001,
      oz: 35.2739619495804,
      lb: 2.20462262184878,
      st: 0.15747304441777,
      ton: 0.00110231131092439,
      longton: 0.000984206527611061,
    },
  },
  {
    values: { value: 150, unit: 'lb' },
    results: {
      mg: 68038855.5,
      g: 68038.8555,
      kg: 68.0388555,
      t: 0.0680388555,
      oz: 2400,
      lb: 150,
      st: 10.7142857142857,
      ton: 0.075,
      longton: 0.0669642857142857,
    },
  },
  {
    values: { value: 11, unit: 'st' },
    results: {
      mg: 69853224.98,
      g: 69853.22498,
      kg: 69.85322498,
      t: 0.06985322498,
      oz: 2464,
      lb: 154,
      st: 11,
      ton: 0.077,
      longton: 0.06875,
    },
  },
  {
    values: { value: 8, unit: 'oz' },
    results: {
      mg: 226796.185,
      g: 226.796185,
      kg: 0.226796185,
      t: 0.000226796185,
      oz: 8,
      lb: 0.5,
      st: 0.0357142857142857,
      ton: 0.00025,
      longton: 0.000223214285714286,
    },
  },
]
