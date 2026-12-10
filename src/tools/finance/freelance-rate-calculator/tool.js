// The hourly rate a freelancer has to charge to take home a given income.
import { MONEY, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  {
    id: 'income',
    type: 'number',
    label: 'Income wanted a year, after tax',
    default: 60000,
    min: 0,
  },
  { id: 'costs', type: 'number', label: 'Business costs a year', default: 8000, min: 0 },
  { id: 'tax', type: 'number', label: 'Tax on profit', default: 25, min: 0, max: 99, suffix: '%' },
  { id: 'hours', type: 'number', label: 'Billable hours a week', default: 25, min: 0, max: 168 },
  { id: 'off', type: 'number', label: 'Weeks off a year', default: 6, min: 0, max: 51 },
]

export const outputs = [
  { id: 'hourly', label: 'Rate an hour', ...MONEY },
  { id: 'day', label: 'Rate a day (8 billable hours)', ...MONEY },
  { id: 'revenue', label: 'To invoice a year', ...MONEY },
  { id: 'month', label: 'To invoice a month (a twelfth of a year)', ...MONEY },
  { id: 'profit', label: 'Profit before tax', ...MONEY },
  { id: 'billable', label: 'Billable hours a year', decimals: 1 },
]

const WEEKS_A_YEAR = 52

export function calculate({ income, costs, tax, hours, off }) {
  const billable = hours * (WEEKS_A_YEAR - off)
  if (billable === 0) throw new ToolError('The billable hours a week must be above 0.')
  const profit = finite(income / (1 - tax / 100))
  const revenue = finite(profit + costs)
  // Rounded up to the cent, so that the year does not end a little short.
  const hourly = Math.ceil((revenue / billable) * 100 - 1e-7) / 100
  return {
    hourly,
    day: toCents(hourly * 8),
    revenue: toCents(revenue),
    month: toCents(revenue / 12),
    profit: toCents(profit),
    billable,
  }
}

export const examples = [
  {
    values: { income: 60000, costs: 8000, tax: 25, hours: 25, off: 6 },
    results: {
      hourly: 76.53,
      day: 612.24,
      revenue: 88000,
      month: 7333.33,
      profit: 80000,
      billable: 1150,
    },
  },
  {
    values: { income: 45000, costs: 3500, tax: 20, hours: 30, off: 5 },
    results: {
      hourly: 42.38,
      day: 339.04,
      revenue: 59750,
      month: 4979.17,
      profit: 56250,
      billable: 1410,
    },
  },
  {
    values: { income: 100000, costs: 15000, tax: 35, hours: 20, off: 8 },
    results: {
      hourly: 191.88,
      day: 1535.04,
      revenue: 168846.15,
      month: 14070.51,
      profit: 153846.15,
      billable: 880,
    },
  },
  {
    values: { income: 30000, costs: 0, tax: 0, hours: 40, off: 0 },
    results: {
      hourly: 14.43,
      day: 115.44,
      revenue: 30000,
      month: 2500,
      profit: 30000,
      billable: 2080,
    },
  },
  {
    values: { income: 0, costs: 2400, tax: 25, hours: 10, off: 4 },
    results: { hourly: 5, day: 40, revenue: 2400, month: 200, profit: 0, billable: 480 },
  },
]

export const invalid = [
  { values: { hours: 0 } },
  { values: { income: 1e308, tax: 99 } },
  { values: { income: 1e308, costs: 1e308, tax: 0 } },
]
