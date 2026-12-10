// Power: energy per unit of time.
import { unitConverter } from '#lib/units/convert.js'
import { POWER } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(POWER, { value: 100, unit: 'hp' })

export const examples = [
  {
    values: { value: 100, unit: 'hp' },
    results: {
      w: 74569.987158227,
      kw: 74.569987158227,
      mw: 0.074569987158227,
      hp: 100,
      ps: 101.3869665424,
      btuh: 254443.357764402,
      kcalh: 64161.5568283024,
      ftlbs: 55000,
      tr: 21.2036131470333,
    },
  },
  {
    values: { value: 1, unit: 'kw' },
    results: {
      w: 1000,
      kw: 1,
      mw: 0.001,
      hp: 1.34102208959503,
      ps: 1.3596216173039,
      btuh: 3412.14163312794,
      kcalh: 860.420650095602,
      ftlbs: 737.562149277265,
      tr: 0.284345136093992,
    },
  },
  {
    values: { value: 12000, unit: 'btuh' },
    results: {
      w: 3516.85284206667,
      kw: 3.51685284206667,
      mw: 0.00351685284206667,
      hp: 4.71617734706645,
      ps: 4.78158914895051,
      btuh: 12000,
      kcalh: 3025.97280866157,
      ftlbs: 2593.89754088655,
      tr: 0.999999999999991,
    },
  },
  {
    values: { value: 150, unit: 'ps' },
    results: {
      w: 110324.8125,
      kw: 110.3248125,
      mw: 0.1103248125,
      hp: 147.94801059293,
      ps: 150,
      btuh: 376443.885898284,
      kcalh: 94925.7468929254,
      ftlbs: 81371.4058261113,
      tr: 31.3703238248567,
    },
  },
]
