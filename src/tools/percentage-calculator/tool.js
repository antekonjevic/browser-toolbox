import { finite } from '../../lib/format.js'

export const inputs = [
  { id: 'percent', type: 'number', label: 'Percent', default: 15, suffix: '%' },
  { id: 'value', type: 'number', label: 'Of', default: 80 },
]

export const outputs = [{ id: 'result', label: 'Result' }]

export const calculate = ({ percent, value }) => ({ result: finite((percent / 100) * value) })

export const examples = [
  { values: { percent: 15, value: 80 }, results: { result: 12 } },
  { values: { percent: 12.5, value: 1000 }, results: { result: 125 } },
  { values: { percent: -50, value: 3 }, results: { result: -1.5 } },
]
