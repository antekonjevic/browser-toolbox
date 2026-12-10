// The rule of 72: about how long money takes to double, next to the exact answer.
import { ToolError } from '#toolkit/tool-error.js'

const finding = (what) => (values) => values.find === what

export const inputs = [
  {
    id: 'find',
    type: 'segmented',
    label: 'Find',
    data: [
      { value: 'years', label: 'The years to double' },
      { value: 'rate', label: 'The rate needed' },
    ],
    default: 'years',
  },
  {
    id: 'rate',
    type: 'number',
    label: 'Growth a year',
    default: 6,
    min: 0,
    suffix: '%',
    show: finding('years'),
  },
  {
    id: 'years',
    type: 'number',
    label: 'Years to double in',
    default: 10,
    min: 0,
    show: finding('rate'),
  },
]

export const outputs = [
  { id: 'rule', label: 'By the rule of 72' },
  { id: 'exact', label: 'Exactly, compounded once a year' },
  { id: 'off', label: 'The rule is off by' },
  { id: 'rule70', label: 'By the rule of 70' },
  { id: 'rule69', label: 'By the rule of 69.3' },
]

const round = (value) => Number(value.toFixed(2))

function differenceText(size, find) {
  const number = round(size)
  if (find === 'years') return `${number} year${number === 1 ? '' : 's'}`
  if (number < 1) return `${number} of a percentage point`
  return `${number} percentage point${number === 1 ? '' : 's'}`
}

export function calculate({ find, rate, years }) {
  const given = find === 'years' ? rate : years
  if (given === 0) {
    throw new ToolError(
      find === 'years' ? 'At 0% nothing ever doubles.' : 'The years must be above 0.',
    )
  }
  const exact =
    find === 'years' ? Math.log(2) / Math.log(1 + rate / 100) : (2 ** (1 / years) - 1) * 100
  const write = (value) => (find === 'years' ? `${round(value)} years` : `${round(value)}%`)
  const rule = 72 / given
  const off = round(rule) - round(exact)
  return {
    rule: write(rule),
    exact: write(exact),
    off:
      off === 0
        ? 'Nothing'
        : `${differenceText(Math.abs(off), find)} too ${off > 0 ? 'much' : 'little'}`,
    rule70: write(70 / given),
    rule69: write(69.3 / given),
  }
}

export const examples = [
  {
    values: { find: 'years', rate: 6 },
    results: {
      rule: '12 years',
      exact: '11.9 years',
      off: '0.1 years too much',
      rule70: '11.67 years',
      rule69: '11.55 years',
    },
  },
  {
    values: { find: 'years', rate: 8 },
    results: {
      rule: '9 years',
      exact: '9.01 years',
      off: '0.01 years too little',
      rule70: '8.75 years',
      rule69: '8.66 years',
    },
  },
  {
    values: { find: 'years', rate: 2 },
    results: {
      rule: '36 years',
      exact: '35 years',
      off: '1 year too much',
      rule70: '35 years',
      rule69: '34.65 years',
    },
  },
  {
    values: { find: 'years', rate: 24 },
    results: {
      rule: '3 years',
      exact: '3.22 years',
      off: '0.22 years too little',
      rule70: '2.92 years',
      rule69: '2.89 years',
    },
  },
  {
    values: { find: 'rate', years: 10 },
    results: {
      rule: '7.2%',
      exact: '7.18%',
      off: '0.02 of a percentage point too much',
      rule70: '7%',
      rule69: '6.93%',
    },
  },
  {
    values: { find: 'rate', years: 7 },
    results: {
      rule: '10.29%',
      exact: '10.41%',
      off: '0.12 of a percentage point too little',
      rule70: '10%',
      rule69: '9.9%',
    },
  },
  {
    values: { find: 'rate', years: 30 },
    results: {
      rule: '2.4%',
      exact: '2.34%',
      off: '0.06 of a percentage point too much',
      rule70: '2.33%',
      rule69: '2.31%',
    },
  },
  {
    values: { find: 'years', rate: 7.85 },
    results: {
      rule: '9.17 years',
      exact: '9.17 years',
      off: 'Nothing',
      rule70: '8.92 years',
      rule69: '8.83 years',
    },
  },
  {
    values: { find: 'rate', years: 1 },
    results: {
      rule: '72%',
      exact: '100%',
      off: '28 percentage points too little',
      rule70: '70%',
      rule69: '69.3%',
    },
  },
  {
    values: { find: 'rate', years: 2.62 },
    results: {
      rule: '27.48%',
      exact: '30.29%',
      off: '2.81 percentage points too little',
      rule70: '26.72%',
      rule69: '26.45%',
    },
  },
  {
    values: { find: 'rate', years: 9.006 },
    results: {
      rule: '7.99%',
      exact: '8%',
      off: '0.01 of a percentage point too little',
      rule70: '7.77%',
      rule69: '7.69%',
    },
  },
  {
    values: { find: 'rate', years: 3.88 },
    results: {
      rule: '18.56%',
      exact: '19.56%',
      off: '1 percentage point too little',
      rule70: '18.04%',
      rule69: '17.86%',
    },
  },
]

export const invalid = [
  { values: { find: 'years', rate: 0 } },
  { values: { find: 'rate', years: 0 } },
]
