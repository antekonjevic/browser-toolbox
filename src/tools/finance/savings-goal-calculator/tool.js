// What to put aside every month to reach a sum, or how long a deposit takes to get there.
import {
  MONEY,
  depositFor,
  futureValue,
  monthsText,
  periodsFor,
  roundUpTo,
  toCents,
} from '#lib/money/money.js'
import { ToolError } from '#toolkit/tool-error.js'

const finding = (what) => (values) => values.find === what

export const inputs = [
  {
    id: 'find',
    type: 'segmented',
    label: 'Find',
    data: [
      { value: 'deposit', label: 'The deposit a month' },
      { value: 'time', label: 'The time it takes' },
    ],
    default: 'deposit',
  },
  { id: 'goal', type: 'number', label: 'Savings goal', default: 10000, min: 0 },
  { id: 'start', type: 'number', label: 'Saved already', default: 0, min: 0 },
  {
    id: 'rate',
    type: 'number',
    label: 'Interest a year, added monthly',
    default: 3,
    min: 0,
    suffix: '%',
  },
  { id: 'term', type: 'number', label: 'Time', default: 5, min: 0, show: finding('deposit') },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Time in',
    data: [
      { value: 'years', label: 'Years' },
      { value: 'months', label: 'Months' },
    ],
    default: 'years',
    show: finding('deposit'),
  },
  {
    id: 'deposit',
    type: 'number',
    label: 'Deposit at the end of every month',
    default: 150,
    min: 0,
    show: finding('time'),
  },
]

export const outputs = [
  { id: 'monthly', label: 'Deposit at the end of every month', ...MONEY },
  { id: 'time', label: 'Time' },
  { id: 'balance', label: 'Balance at the end', ...MONEY },
  { id: 'paid', label: 'Paid in, with what was saved already', ...MONEY },
  { id: 'interest', label: 'Interest earned', ...MONEY },
]

// More than this is no plan, and the numbers stop meaning anything.
const MOST_MONTHS = 1200

function monthsOf({ term, unit }) {
  const months = Math.round((unit === 'years' ? term * 12 : term) * 1e6) / 1e6
  if (!Number.isInteger(months) || months < 1) {
    throw new ToolError('The time must come to a whole number of months, 1 or more.')
  }
  if (months > MOST_MONTHS) throw new ToolError('The time can be 100 years at most.')
  return months
}

function monthsNeeded({ goal, start, deposit }, rate) {
  const months = Math.ceil(periodsFor(goal, start, deposit, rate) - 1e-9)
  if (months === Infinity) {
    throw new ToolError(
      'With no deposit, and nothing saved or no interest, the goal is never reached.',
    )
  }
  if (months > MOST_MONTHS) {
    throw new ToolError('That takes more than 100 years. Try a larger deposit.')
  }
  return months
}

export function calculate(values) {
  const { find, goal, start } = values
  const rate = values.rate / 1200
  const months = find === 'deposit' ? monthsOf(values) : monthsNeeded(values, rate)
  // Rounded up to the cent, so that the goal is reached and not missed by a little.
  const monthly =
    find === 'deposit'
      ? roundUpTo(Math.max(depositFor(goal, start, rate, months), 0), 0.01)
      : values.deposit
  const balance = toCents(futureValue(start, monthly, rate, months))
  if (!Number.isFinite(balance)) throw new ToolError('Those numbers are too large.')
  const paid = toCents(start + monthly * months)
  return {
    monthly,
    time: monthsText(months),
    balance,
    paid,
    interest: toCents(balance - paid),
  }
}

export const examples = [
  {
    values: { find: 'deposit', goal: 10000, start: 0, rate: 3, term: 5, unit: 'years' },
    results: { monthly: 154.69, time: '5 years', balance: 10000.2, paid: 9281.4, interest: 718.8 },
  },
  {
    values: { find: 'deposit', goal: 25000, start: 5000, rate: 4.5, term: 30, unit: 'months' },
    results: {
      monthly: 612.37,
      time: '2 years and 6 months',
      balance: 25000.08,
      paid: 23371.1,
      interest: 1628.98,
    },
  },
  {
    values: { find: 'deposit', goal: 1200, start: 0, rate: 0, term: 1, unit: 'years' },
    results: { monthly: 100, time: '1 year', balance: 1200, paid: 1200, interest: 0 },
  },
  {
    values: { find: 'deposit', goal: 5000, start: 4900, rate: 5, term: 2, unit: 'years' },
    results: { monthly: 0, time: '2 years', balance: 5414.21, paid: 4900, interest: 514.21 },
  },
  {
    values: { find: 'time', goal: 10000, start: 0, rate: 3, deposit: 150 },
    results: {
      monthly: 150,
      time: '5 years and 2 months',
      balance: 10045.93,
      paid: 9300,
      interest: 745.93,
    },
  },
  {
    values: { find: 'time', goal: 20000, start: 10000, rate: 6, deposit: 0 },
    results: {
      monthly: 0,
      time: '11 years and 7 months',
      balance: 20002.42,
      paid: 10000,
      interest: 10002.42,
    },
  },
  {
    values: { find: 'time', goal: 3000, start: 500, rate: 0, deposit: 200 },
    results: { monthly: 200, time: '1 year and 1 month', balance: 3100, paid: 3100, interest: 0 },
  },
  {
    values: { find: 'time', goal: 1000, start: 1500, rate: 2, deposit: 50 },
    results: { monthly: 50, time: '0 months', balance: 1500, paid: 1500, interest: 0 },
  },
]

export const invalid = [
  { values: { find: 'deposit', term: 0 } },
  { values: { find: 'deposit', term: 2.3 } },
  { values: { find: 'deposit', term: 101 } },
  { values: { find: 'deposit', goal: 1e308, rate: 1e308, term: 100 } },
  { values: { find: 'time', goal: 1000, start: 0, rate: 5, deposit: 0 } },
  { values: { find: 'time', goal: 1000, start: 500, rate: 0, deposit: 0 } },
  { values: { find: 'time', goal: 1e9, start: 0, rate: 0, deposit: 1 } },
]
