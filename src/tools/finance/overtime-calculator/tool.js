// Pay for a week with overtime.
import { MONEY, toCents } from '#lib/money/money.js'

export const inputs = [
  { id: 'rate', type: 'number', label: 'Hourly pay', default: 20, min: 0 },
  { id: 'hours', type: 'number', label: 'Hours worked', default: 48, min: 0 },
  { id: 'regular', type: 'number', label: 'Regular hours', default: 40, min: 0 },
  { id: 'factor', type: 'number', label: 'Overtime pays', default: 1.5, min: 0, suffix: '\u{d7}' },
]

export const outputs = [
  { id: 'overtimeHours', label: 'Overtime hours', decimals: 2 },
  { id: 'overtimeRate', label: 'Overtime hourly pay', ...MONEY },
  { id: 'regularPay', label: 'Regular pay', ...MONEY },
  { id: 'overtimePay', label: 'Overtime pay', ...MONEY },
  { id: 'total', label: 'Total pay', ...MONEY },
]

export function calculate({ rate, hours, regular, factor }) {
  const overtimeHours = Math.max(0, hours - regular)
  const regularPay = toCents(rate * Math.min(hours, regular))
  const overtimePay = toCents(rate * factor * overtimeHours)
  return {
    overtimeHours,
    overtimeRate: toCents(rate * factor),
    regularPay,
    overtimePay,
    total: toCents(regularPay + overtimePay),
  }
}

export const examples = [
  {
    values: { rate: 20, hours: 48, regular: 40, factor: 1.5 },
    results: { overtimeHours: 8, overtimeRate: 30, regularPay: 800, overtimePay: 240, total: 1040 },
  },
  {
    values: { rate: 17.25, hours: 52.5, regular: 40, factor: 1.5 },
    results: {
      overtimeHours: 12.5,
      overtimeRate: 25.88,
      regularPay: 690,
      overtimePay: 323.44,
      total: 1013.44,
    },
  },
  {
    values: { rate: 30, hours: 35, regular: 40 },
    results: { overtimeHours: 0, overtimeRate: 45, regularPay: 1050, overtimePay: 0, total: 1050 },
  },
  {
    values: { rate: 25, hours: 45, regular: 37.5, factor: 2 },
    results: {
      overtimeHours: 7.5,
      overtimeRate: 50,
      regularPay: 937.5,
      overtimePay: 375,
      total: 1312.5,
    },
  },
]
