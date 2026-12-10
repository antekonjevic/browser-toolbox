// Lengths and distances, metric and imperial.
import { unitConverter } from '#lib/units/convert.js'
import { LENGTH } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(LENGTH, { unit: 'mi' })

export const examples = [
  {
    values: { value: 1, unit: 'mi' },
    results: {
      nm: 1609344000000,
      um: 1609344000,
      mm: 1609344,
      cm: 160934.4,
      m: 1609.344,
      km: 1.609344,
      in: 63360,
      ft: 5280,
      yd: 1760,
      mi: 1,
      nmi: 0.868976241900648,
    },
  },
  {
    values: { value: 180, unit: 'cm' },
    results: {
      nm: 1800000000,
      um: 1800000,
      mm: 1800,
      cm: 180,
      m: 1.8,
      km: 0.0018,
      in: 70.8661417322835,
      ft: 5.90551181102362,
      yd: 1.96850393700787,
      mi: 0.0011184681460272,
      nmi: 0.000971922246220302,
    },
  },
  {
    values: { value: 5, unit: 'ft' },
    results: {
      nm: 1524000000,
      um: 1524000,
      mm: 1524,
      cm: 152.4,
      m: 1.524,
      km: 0.001524,
      in: 60,
      ft: 5,
      yd: 1.66666666666667,
      mi: 0.000946969696969697,
      nmi: 0.000822894168466523,
    },
  },
  {
    values: { value: 0.5, unit: 'nmi' },
    results: {
      nm: 926000000000,
      um: 926000000,
      mm: 926000,
      cm: 92600,
      m: 926,
      km: 0.926,
      in: 36456.6929133858,
      ft: 3038.05774278215,
      yd: 1012.68591426072,
      mi: 0.575389724011771,
      nmi: 0.5,
    },
  },
]
