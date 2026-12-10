// The monthly payment of a mortgage, with the down payment and the costs around it.
import { MONEY, loanPayment, toCents } from '#lib/money/money.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'price', type: 'number', label: 'Home price', default: 400000, min: 0 },
  { id: 'down', type: 'number', label: 'Down payment', default: 20, min: 0 },
  {
    id: 'downIn',
    type: 'segmented',
    label: 'Down payment in',
    data: [
      { value: 'percent', label: 'Percent of the price' },
      { value: 'amount', label: 'Money' },
    ],
    default: 'percent',
  },
  { id: 'rate', type: 'number', label: 'Interest a year', default: 6.5, min: 0, suffix: '%' },
  { id: 'years', type: 'number', label: 'Term in years', default: 30, min: 0 },
  { id: 'tax', type: 'number', label: 'Property tax a year', default: 0, min: 0 },
  { id: 'insurance', type: 'number', label: 'Home insurance a year', default: 0, min: 0 },
  { id: 'other', type: 'number', label: 'Other costs a month', default: 0, min: 0 },
]

export const outputs = [
  { id: 'payment', label: 'Monthly payment on the loan', ...MONEY },
  { id: 'monthly', label: 'A month with tax, insurance and other costs', ...MONEY },
  { id: 'loan', label: 'Loan amount', ...MONEY },
  { id: 'downAmount', label: 'Down payment', ...MONEY },
  { id: 'downShare', label: 'Down payment as a share of the price', decimals: 2, suffix: '%' },
  { id: 'interest', label: 'Interest over the whole term', ...MONEY },
  { id: 'total', label: 'Paid on the loan in all', ...MONEY },
]

function downPayment({ price, down, downIn }) {
  const amount = downIn === 'percent' ? toCents((price * down) / 100) : down
  if (amount > price) throw new ToolError('The down payment is more than the price of the home.')
  return amount
}

export function calculate(values) {
  const { price, rate, years, tax, insurance, other } = values
  const count = Math.round(years * 12 * 1e6) / 1e6
  if (!Number.isInteger(count) || count < 1) {
    throw new ToolError('The term must come to a whole number of months, 1 or more.')
  }
  const downAmount = downPayment(values)
  const loan = toCents(price - downAmount)
  const payment = finite(loanPayment(loan, rate / 1200, count))
  const total = toCents(payment * count)
  return {
    payment: toCents(payment),
    monthly: toCents(payment + (tax + insurance) / 12 + other),
    loan,
    downAmount,
    downShare: price === 0 ? 0 : (downAmount / price) * 100,
    interest: toCents(total - loan),
    total,
  }
}

export const examples = [
  {
    values: { price: 400000, down: 20, downIn: 'percent', rate: 6.5, years: 30 },
    results: {
      payment: 2022.62,
      monthly: 2022.62,
      loan: 320000,
      downAmount: 80000,
      downShare: 20,
      interest: 408142.36,
      total: 728142.36,
    },
  },
  {
    values: {
      price: 350000,
      down: 35000,
      downIn: 'amount',
      rate: 7,
      years: 30,
      tax: 4200,
      insurance: 1500,
      other: 120,
    },
    results: {
      payment: 2095.7,
      monthly: 2690.7,
      loan: 315000,
      downAmount: 35000,
      downShare: 10,
      interest: 439453.03,
      total: 754453.03,
    },
  },
  {
    values: { price: 250000, down: 10, downIn: 'percent', rate: 5.25, years: 15, tax: 3000 },
    results: {
      payment: 1808.72,
      monthly: 2058.72,
      loan: 225000,
      downAmount: 25000,
      downShare: 10,
      interest: 100570.47,
      total: 325570.47,
    },
  },
  {
    values: { price: 180000, down: 0, downIn: 'percent', rate: 0, years: 20 },
    results: {
      payment: 750,
      monthly: 750,
      loan: 180000,
      downAmount: 0,
      downShare: 0,
      interest: 0,
      total: 180000,
    },
  },
  {
    values: { price: 500000, down: 100, downIn: 'percent', rate: 6, years: 25, insurance: 1800 },
    results: {
      payment: 0,
      monthly: 150,
      loan: 0,
      downAmount: 500000,
      downShare: 100,
      interest: 0,
      total: 0,
    },
  },
  {
    values: { price: 320000, down: 64000, downIn: 'amount', rate: 3.9, years: 12.5 },
    results: {
      payment: 2159.05,
      monthly: 2159.05,
      loan: 256000,
      downAmount: 64000,
      downShare: 20,
      interest: 67857.68,
      total: 323857.68,
    },
  },
  {
    values: { price: 0, down: 20, downIn: 'percent', rate: 6.5, years: 30, tax: 1200 },
    results: {
      payment: 0,
      monthly: 100,
      loan: 0,
      downAmount: 0,
      downShare: 0,
      interest: 0,
      total: 0,
    },
  },
]

export const invalid = [
  { values: { years: 0 } },
  { values: { years: 10.3 } },
  { values: { down: 101, downIn: 'percent' } },
  { values: { price: 100000, down: 100001, downIn: 'amount' } },
  { values: { price: 1e308, down: 0, rate: 1e308, years: 30 } },
]
