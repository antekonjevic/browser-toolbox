// Amounts of energy.
import { unitConverter } from '#lib/units/convert.js'
import { ENERGY } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(ENERGY, { unit: 'kwh' })

export const examples = [
  {
    values: { value: 1, unit: 'kwh' },
    results: {
      j: 3600000,
      kj: 3600,
      mj: 3.6,
      cal: 860420.650095602,
      kcal: 860.420650095602,
      wh: 1000,
      kwh: 1,
      btu: 3412.14163312794,
      ftlb: 2655223.73739816,
      ev: 2.2469432668058746e25,
    },
  },
  {
    values: { value: 2000, unit: 'kcal' },
    results: {
      j: 8368000,
      kj: 8368,
      mj: 8.368,
      cal: 2000000,
      kcal: 2000,
      wh: 2324.44444444444,
      kwh: 2.32444444444444,
      btu: 7931.33366278184,
      ftlb: 6171920.06515216,
      ev: 5.2228947935087665e25,
    },
  },
  {
    values: { value: 1, unit: 'btu' },
    results: {
      j: 1055.05585262,
      kj: 1.05505585262,
      mj: 0.00105505585262,
      cal: 252.164400721797,
      kcal: 0.252164400721797,
      wh: 0.293071070172222,
      kwh: 0.000293071070172222,
      btu: 1,
      ftlb: 778.169262265965,
      ev: 6.585140678190667e21,
    },
  },
  {
    values: { value: 1, unit: 'ev' },
    results: {
      j: 1.602176634e-19,
      kj: 1.602176634e-22,
      mj: 1.602176634e-25,
      cal: 3.8292940583174e-20,
      kcal: 3.8292940583174e-23,
      wh: 4.45049065e-23,
      kwh: 4.45049065e-26,
      btu: 1.51857044347116e-22,
      ftlb: 1.18170484169485e-19,
      ev: 1,
    },
  },
]
