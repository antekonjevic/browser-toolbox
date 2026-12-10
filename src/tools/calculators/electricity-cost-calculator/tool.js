// What an appliance costs to run.
import { MONEY, toCents } from '#lib/money/money.js'

export const inputs = [
  { id: 'power', type: 'number', label: 'Power', default: 1000, min: 0 },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Power in',
    data: [
      { value: 'w', label: 'Watts' },
      { value: 'kw', label: 'Kilowatts' },
    ],
    default: 'w',
  },
  { id: 'hours', type: 'number', label: 'Hours a day', default: 3, min: 0, max: 24 },
  { id: 'price', type: 'number', label: 'Price per kWh', default: 0.3, min: 0 },
]

export const outputs = [
  { id: 'energy', label: 'Energy a day', decimals: 3, suffix: ' kWh' },
  { id: 'day', label: 'Cost a day', ...MONEY },
  { id: 'week', label: 'Cost a week', ...MONEY },
  { id: 'month', label: 'Cost a month (a twelfth of a year)', ...MONEY },
  { id: 'year', label: 'Cost a year (365 days)', ...MONEY },
  { id: 'yearEnergy', label: 'Energy a year', decimals: 1, suffix: ' kWh' },
]

export function calculate({ power, unit, hours, price }) {
  const energy = (unit === 'w' ? power / 1000 : power) * hours
  const day = energy * price
  // A year of 365 days, and a month that is a twelfth of it.
  return {
    energy,
    day: toCents(day),
    week: toCents(day * 7),
    month: toCents((day * 365) / 12),
    year: toCents(day * 365),
    yearEnergy: energy * 365,
  }
}

export const examples = [
  {
    values: { power: 1000, unit: 'w', hours: 3, price: 0.3 },
    results: { energy: 3, day: 0.9, week: 6.3, month: 27.38, year: 328.5, yearEnergy: 1095 },
  },
  {
    values: { power: 60, hours: 5, price: 0.15 },
    results: { energy: 0.3, day: 0.05, week: 0.32, month: 1.37, year: 16.43, yearEnergy: 109.5 },
  },
  {
    values: { power: 2.2, unit: 'kw', hours: 1.5, price: 0.28 },
    results: { energy: 3.3, day: 0.92, week: 6.47, month: 28.11, year: 337.26, yearEnergy: 1204.5 },
  },
  {
    values: { power: 150, hours: 24, price: 0.4 },
    results: { energy: 3.6, day: 1.44, week: 10.08, month: 43.8, year: 525.6, yearEnergy: 1314 },
  },
]
