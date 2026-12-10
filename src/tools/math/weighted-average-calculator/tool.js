// A weighted average: each value counts as much as its weight says.
import { total } from '#lib/math/statistics.js'
import { parseNumber } from '#toolkit/fields.js'
import { ToolError } from '#toolkit/tool-error.js'

export const emptyRow = () => ({ value: '', weight: '' })
const row = (value, weight) => ({ value, weight })

export const fields = [
  {
    id: 'rows',
    type: 'items',
    label: 'Values and their weights',
    description:
      'A weight says how much a value counts: credits, percentages, quantities. Empty rows are left out.',
    columns: [
      { key: 'value', label: 'Value' },
      { key: 'weight', label: 'Weight' },
    ],
    empty: emptyRow,
    default: [row('90', '30'), row('80', '30'), row('70', '40')],
  },
]

export const outputs = [
  { id: 'average', label: 'Weighted average', significant: 10 },
  { id: 'weights', label: 'Sum of the weights', significant: 12 },
  { id: 'count', label: 'Rows counted', decimals: 0 },
  { id: 'plain', label: 'Plain average, without weights', significant: 10 },
]

export const outputLabel = 'Working'

const write = (value) => String(Number(value.toPrecision(12)))

/** The number in a cell, or null when it is empty. */
function readCell(text, place, name) {
  const { value, error } = parseNumber(String(text))
  if (error) throw new ToolError(`Row ${place}, ${name}: ${error}`)
  return value
}

export function build({ rows }) {
  const counted = []
  rows.forEach((one, index) => {
    const place = index + 1
    const value = readCell(one.value, place, 'value')
    const weight = readCell(one.weight, place, 'weight')
    if (value === null && weight === null) return
    if (value === null) throw new ToolError(`Row ${place} has a weight but no value.`)
    if (weight === null) throw new ToolError(`Row ${place} has a value but no weight.`)
    if (weight < 0) throw new ToolError(`Row ${place}: a weight cannot be negative.`)
    counted.push({ value, weight })
  })
  if (counted.length === 0) throw new ToolError('Fill in at least one value and its weight.')
  const weights = total(counted.map((one) => one.weight))
  if (weights === 0) {
    throw new ToolError('The weights add up to 0, so no value counts. Give one a weight above 0.')
  }
  const products = total(counted.map((one) => one.value * one.weight))
  const average = products / weights
  if (!Number.isFinite(average)) throw new ToolError('Those numbers are too large.')
  const lines = counted.map(
    (one) => `${write(one.value)} \u{d7} ${write(one.weight)} = ${write(one.value * one.weight)}`,
  )
  lines.push(`${write(products)} \u{f7} ${write(weights)} = ${write(average)}`)
  return {
    average,
    weights,
    count: counted.length,
    plain: total(counted.map((one) => one.value)) / counted.length,
    text: lines.join('\n'),
  }
}

export const examples = [
  {
    values: { rows: [row('90', '30'), row('80', '30'), row('70', '40')] },
    note: 'Values 90, 80 and 70 with the weights 30, 30 and 40',
    output: {
      average: 79,
      weights: 100,
      count: 3,
      plain: 80,
      text: '90 × 30 = 2700\n80 × 30 = 2400\n70 × 40 = 2800\n7900 ÷ 100 = 79',
    },
  },
  {
    values: { rows: [row('4.0', '3'), row('3.3', '4'), row('3.7', '3'), row('2.7', '2')] },
    output: {
      average: 3.475,
      weights: 12,
      count: 4,
      plain: 3.425,
      text: '4 × 3 = 12\n3.3 × 4 = 13.2\n3.7 × 3 = 11.1\n2.7 × 2 = 5.4\n41.7 ÷ 12 = 3.475',
    },
  },
  {
    values: { rows: [row('12.50', '200'), emptyRow(), row('13.10', '50')] },
    output: {
      average: 12.62,
      weights: 250,
      count: 2,
      plain: 12.8,
      text: '12.5 × 200 = 2500\n13.1 × 50 = 655\n3155 ÷ 250 = 12.62',
    },
  },
  {
    values: { rows: [row('-5', '1'), row('5', '3'), row('100', '0')] },
    output: {
      average: 2.5,
      weights: 4,
      count: 3,
      plain: 33.333333333333336,
      text: '-5 × 1 = -5\n5 × 3 = 15\n100 × 0 = 0\n10 ÷ 4 = 2.5',
    },
  },
  {
    values: { rows: [row('1,200', '0.25'), row('800', '0.75')] },
    output: {
      average: 900,
      weights: 1,
      count: 2,
      plain: 1000,
      text: '1200 × 0.25 = 300\n800 × 0.75 = 600\n900 ÷ 1 = 900',
    },
  },
]

export const invalid = [
  { values: { rows: [] } },
  { values: { rows: [emptyRow()] } },
  { values: { rows: [row('5', '')] } },
  { values: { rows: [row('', '5')] } },
  { values: { rows: [row('5', '-1')] } },
  { values: { rows: [row('5', '0'), row('6', '0')] } },
  { values: { rows: [row('five', '1')] } },
  { values: { rows: [row('5', '1,5')] } },
  { values: { rows: [row('1e308', '1e308')] } },
]
