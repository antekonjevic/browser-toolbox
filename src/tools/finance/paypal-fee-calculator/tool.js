// What PayPal keeps of a payment, and what to ask for to be left with the full amount.
import {
  PAYPAL,
  afterFee,
  amountFor,
  feeChoices,
  feeOn,
  feeText,
  withExtra,
} from '#lib/money/fees.js'
import { MONEY } from '#lib/money/money.js'

const own = (values) => values.kind === 'own'

export const inputs = [
  { id: 'amount', type: 'number', label: 'Amount', default: 100, min: 0, max: 1e12 },
  {
    id: 'kind',
    type: 'select',
    label: 'Payment',
    data: [...feeChoices(PAYPAL.fees), { value: 'own', label: 'My own rate' }],
    default: 'checkout',
  },
  {
    id: 'abroad',
    type: 'switch',
    label: `The payer is in another country (+${PAYPAL.abroad}%)`,
    default: false,
    show: (values) => !own(values),
  },
  {
    id: 'percent',
    type: 'number',
    label: 'Fee',
    default: 3.49,
    min: 0,
    max: 99,
    suffix: '%',
    show: own,
  },
  { id: 'fixed', type: 'number', label: 'Fixed fee', default: 0.49, min: 0, show: own },
]

export const outputs = [
  { id: 'fee', label: 'PayPal keeps', ...MONEY },
  { id: 'net', label: 'You receive', ...MONEY },
  { id: 'rate', label: 'The fee' },
  { id: 'share', label: 'Fee as a share of the amount', decimals: 2, suffix: '%' },
  { id: 'ask', label: 'To receive the full amount, ask for', ...MONEY },
  { id: 'askFee', label: 'Fee on that', ...MONEY },
]

function feeOf({ kind, abroad, percent, fixed }) {
  if (kind === 'own') return { percent, fixed }
  const fee = PAYPAL.fees.find((one) => one.id === kind)
  return abroad ? withExtra(fee, PAYPAL.abroad) : fee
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
    values: { amount: 100, kind: 'checkout', abroad: false },
    results: {
      fee: 3.98,
      net: 96.02,
      rate: '3.49% + 0.49',
      share: 3.9800000000000004,
      ask: 104.12,
      askFee: 4.12,
    },
  },
  {
    values: { amount: 100, kind: 'checkout', abroad: true },
    results: {
      fee: 5.48,
      net: 94.52,
      rate: '4.99% + 0.49',
      share: 5.48,
      ask: 105.77,
      askFee: 5.77,
    },
  },
  {
    values: { amount: 49.99, kind: 'card', abroad: false },
    results: {
      fee: 1.98,
      net: 48.01,
      rate: '2.99% + 0.49',
      share: 3.960792158431686,
      ask: 52.04,
      askFee: 2.05,
    },
  },
  {
    values: { amount: 1250, kind: 'advanced', abroad: false },
    results: {
      fee: 36.42,
      net: 1213.58,
      rate: '2.89% + 0.29',
      share: 2.9136,
      ask: 1287.5,
      askFee: 37.5,
    },
  },
  {
    values: { amount: 20, kind: 'goods', abroad: false },
    results: { fee: 0.6, net: 19.4, rate: '2.99%', share: 3, ask: 20.62, askFee: 0.62 },
  },
  {
    values: { amount: 8.5, kind: 'present', abroad: false },
    results: {
      fee: 0.28,
      net: 8.22,
      rate: '2.29% + 0.09',
      share: 3.294117647058824,
      ask: 8.79,
      askFee: 0.29,
    },
  },
  {
    values: { amount: 0.3, kind: 'checkout', abroad: false },
    results: { fee: 0.3, net: 0, rate: '3.49% + 0.49', share: 100, ask: 0.82, askFee: 0.52 },
  },
  {
    values: { amount: 250, kind: 'own', percent: 2.9, fixed: 0.35 },
    results: { fee: 7.6, net: 242.4, rate: '2.9% + 0.35', share: 3.04, ask: 257.83, askFee: 7.83 },
  },
  {
    values: { amount: 250, kind: 'own', percent: 0, fixed: 0 },
    results: { fee: 0, net: 250, rate: 'No fee', share: 0, ask: 250, askFee: 0 },
  },
]

export const invalid = [
  { values: { kind: 'own', percent: 100, fixed: 0 } },
  { values: { kind: 'own', percent: 250, fixed: 1 } },
]
