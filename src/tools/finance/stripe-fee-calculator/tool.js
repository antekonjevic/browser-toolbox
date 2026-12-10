// What Stripe keeps of a payment, and what to charge to be left with the full amount.
import {
  STRIPE,
  afterFee,
  amountFor,
  feeChoices,
  feeOn,
  feeText,
  withExtra,
} from '#lib/money/fees.js'
import { MONEY } from '#lib/money/money.js'

const countryOf = (id) => STRIPE.countries.find((country) => country.id === id)
const chosen = (values) =>
  countryOf(values.country).fees.find((fee) => fee.id === values[values.country])

export const inputs = [
  { id: 'amount', type: 'number', label: 'Amount', default: 100, min: 0, max: 1e12 },
  {
    id: 'country',
    type: 'select',
    label: 'Stripe account in',
    data: [
      ...STRIPE.countries.map((country) => ({ value: country.id, label: country.name })),
      { value: 'own', label: 'Another country: my own rate' },
    ],
    default: 'us',
  },
  ...STRIPE.countries.map((country) => ({
    id: country.id,
    type: 'select',
    label: 'Payment',
    data: feeChoices(country.fees),
    default: country.fees[0].id,
    show: (values) => values.country === country.id,
  })),
  {
    id: 'converted',
    type: 'switch',
    label: 'The currency is converted (+1% in the United States, +2% in Europe)',
    default: false,
    // A bank debit is in the account's own currency.
    show: (values) => values.country !== 'own' && chosen(values).cards !== false,
  },
  {
    id: 'percent',
    type: 'number',
    label: 'Fee',
    default: 2.9,
    min: 0,
    max: 99,
    suffix: '%',
    show: (values) => values.country === 'own',
  },
  {
    id: 'fixed',
    type: 'number',
    label: 'Fixed fee',
    default: 0.3,
    min: 0,
    show: (values) => values.country === 'own',
  },
]

export const outputs = [
  { id: 'fee', label: 'Stripe keeps', ...MONEY },
  { id: 'net', label: 'You receive', ...MONEY },
  { id: 'rate', label: 'The fee' },
  { id: 'share', label: 'Fee as a share of the amount', decimals: 2, suffix: '%' },
  { id: 'ask', label: 'To receive the full amount, charge', ...MONEY },
  { id: 'askFee', label: 'Fee on that', ...MONEY },
]

function feeOf(values) {
  if (values.country === 'own') return { percent: values.percent, fixed: values.fixed }
  const fee = chosen(values)
  const converted = values.converted && fee.cards !== false
  return converted ? withExtra(fee, countryOf(values.country).conversion) : fee
}

export function calculate(values) {
  const { amount } = values
  const fee = feeOf(values)
  const kept = feeOn(amount, fee)
  const ask = amountFor(amount, fee)
  return {
    fee: kept,
    net: afterFee(amount, fee),
    rate: feeText(fee) || 'No fee',
    share: amount === 0 ? 0 : (kept / amount) * 100,
    ask,
    askFee: feeOn(ask, fee),
  }
}

export const examples = [
  {
    values: { amount: 100, country: 'us', us: 'card', converted: false },
    results: { fee: 3.2, net: 96.8, rate: '2.9% + 0.30', share: 3.2, ask: 103.3, askFee: 3.3 },
  },
  {
    values: { amount: 100, country: 'us', us: 'abroad', converted: true },
    results: { fee: 5.7, net: 94.3, rate: '5.4% + 0.30', share: 5.7, ask: 106.03, askFee: 6.03 },
  },
  {
    values: { amount: 12.5, country: 'us', us: 'present', converted: false },
    results: { fee: 0.39, net: 12.11, rate: '2.7% + 0.05', share: 3.12, ask: 12.9, askFee: 0.4 },
  },
  {
    values: { amount: 2400, country: 'us', us: 'debit', converted: true },
    results: {
      fee: 5,
      net: 2395,
      rate: '0.8%, at most 5.00',
      share: 0.20833333333333334,
      ask: 2405,
      askFee: 5,
    },
  },
  {
    values: { amount: 100, country: 'uk', uk: 'card', converted: false },
    results: {
      fee: 1.7,
      net: 98.3,
      rate: '1.5% + 0.20',
      share: 1.7000000000000002,
      ask: 101.73,
      askFee: 1.73,
    },
  },
  {
    values: { amount: 64.99, country: 'uk', uk: 'abroad', converted: true },
    results: {
      fee: 3.55,
      net: 61.44,
      rate: '5.15% + 0.20',
      share: 5.462378827511925,
      ask: 68.73,
      askFee: 3.74,
    },
  },
  {
    values: { amount: 15, country: 'uk', uk: 'debit' },
    results: {
      fee: 0.2,
      net: 14.8,
      rate: '1%, at least 0.20, at most 4.00',
      share: 1.3333333333333335,
      ask: 15.2,
      askFee: 0.2,
    },
  },
  {
    values: { amount: 100, country: 'euro', euro: 'card', converted: false },
    results: {
      fee: 1.75,
      net: 98.25,
      rate: '1.5% + 0.25',
      share: 1.7500000000000002,
      ask: 101.78,
      askFee: 1.78,
    },
  },
  {
    values: { amount: 39, country: 'euro', euro: 'debit' },
    results: {
      fee: 0.35,
      net: 38.65,
      rate: '0.35',
      share: 0.8974358974358974,
      ask: 39.35,
      askFee: 0.35,
    },
  },
  {
    values: { amount: 250, country: 'own', percent: 1.75, fixed: 0.3 },
    results: {
      fee: 4.68,
      net: 245.32,
      rate: '1.75% + 0.30',
      share: 1.872,
      ask: 254.76,
      askFee: 4.76,
    },
  },
  {
    values: { amount: 250, country: 'own', percent: 0, fixed: 0 },
    results: { fee: 0, net: 250, rate: 'No fee', share: 0, ask: 250, askFee: 0 },
  },
]

export const invalid = [
  { values: { country: 'own', percent: 100, fixed: 0 } },
  { values: { country: 'own', percent: 250, fixed: 1 } },
]
