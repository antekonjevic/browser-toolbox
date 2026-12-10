// The waits of a retry policy: how long each retry waits, and how long they take together.
import { waitText } from '#lib/cloud/amounts.js'
import { backoffPlan } from '#lib/cloud/backoff.js'

const TIME = { type: 'number', suffix: ' ms' }

export const fields = [
  { id: 'base', ...TIME, label: 'First wait', default: 100, min: 1, max: 3_600_000, integer: true },
  {
    id: 'factor',
    type: 'number',
    label: 'Multiply each time by',
    default: 2,
    min: 1,
    max: 10,
    show: ({ jitter }) => jitter !== 'decorrelated',
  },
  {
    id: 'cap',
    ...TIME,
    label: 'Longest wait',
    description: 'Empty for no limit',
    default: 30_000,
    min: 1,
    integer: true,
    optional: true,
  },
  { id: 'retries', type: 'number', label: 'Retries', default: 8, min: 1, max: 50, integer: true },
  {
    id: 'jitter',
    type: 'select',
    label: 'Randomness (jitter)',
    data: [
      { value: 'none', label: 'None: every wait is fixed' },
      { value: 'full', label: 'Full: anything from 0 to the wait' },
      { value: 'equal', label: 'Equal: half fixed, half random' },
      { value: 'decorrelated', label: 'Decorrelated: up to 3 times the last wait' },
    ],
    default: 'full',
  },
]

export const outputs = [
  { id: 'total', label: 'Waited in all, this time' },
  { id: 'leastTotal', label: 'At best' },
  { id: 'mostTotal', label: 'At worst' },
  { id: 'longest', label: 'Longest single wait there can be' },
  { id: 'capped', label: 'Limit reached' },
  { id: 'attempts', label: 'Attempts with the first one' },
]

export const outputLabel = 'Schedule'
export const again = 'Draw again'

const seconds = (milliseconds) => waitText(milliseconds / 1000)
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)

export function build({ base, factor, cap, retries, jitter }, random) {
  // A program sleeps for whole milliseconds, so the waits are rounded to them.
  let waited = 0
  const rows = backoffPlan({ base, factor, cap, retries, jitter }, random).map((row) => {
    const wait = Math.round(row.wait)
    waited += wait
    return { ...row, least: Math.round(row.least), most: Math.round(row.most), wait, total: waited }
  })
  const first = cap === null ? undefined : rows.find((row) => row.most >= cap)
  const lines = rows.map((row) => {
    const range =
      row.least === row.most ? '' : ` (from ${seconds(row.least)} to ${seconds(row.most)})`
    return `Retry ${row.retry}: wait ${seconds(row.wait)}${range}, ${seconds(row.total)} in all`
  })
  return {
    total: seconds(rows.at(-1).total),
    leastTotal: seconds(sum(rows, 'least')),
    mostTotal: seconds(sum(rows, 'most')),
    longest: seconds(Math.max(...rows.map((row) => row.most))),
    capped: first ? `At retry ${first.retry}` : 'Never',
    attempts: retries + 1,
    rows,
    text: lines.join('\n'),
  }
}

export const examples = [
  {
    values: { base: 100, factor: 2, cap: 30_000, retries: 8, jitter: 'none' },
    output: {
      total: '25.5 seconds',
      leastTotal: '25.5 seconds',
      mostTotal: '25.5 seconds',
      longest: '12.8 seconds',
      capped: 'Never',
      attempts: 9,
      rows: [
        { retry: 1, least: 100, most: 100, wait: 100, total: 100 },
        { retry: 2, least: 200, most: 200, wait: 200, total: 300 },
        { retry: 3, least: 400, most: 400, wait: 400, total: 700 },
        { retry: 4, least: 800, most: 800, wait: 800, total: 1500 },
        { retry: 5, least: 1600, most: 1600, wait: 1600, total: 3100 },
        { retry: 6, least: 3200, most: 3200, wait: 3200, total: 6300 },
        { retry: 7, least: 6400, most: 6400, wait: 6400, total: 12700 },
        { retry: 8, least: 12800, most: 12800, wait: 12800, total: 25500 },
      ],
      text: 'Retry 1: wait 100 ms, 100 ms in all\nRetry 2: wait 200 ms, 300 ms in all\nRetry 3: wait 400 ms, 700 ms in all\nRetry 4: wait 800 ms, 1.5 seconds in all\nRetry 5: wait 1.6 seconds, 3.1 seconds in all\nRetry 6: wait 3.2 seconds, 6.3 seconds in all\nRetry 7: wait 6.4 seconds, 12.7 seconds in all\nRetry 8: wait 12.8 seconds, 25.5 seconds in all',
    },
  },
  {
    values: { base: 100, factor: 2, cap: 2000, retries: 6, jitter: 'full' },
    seed: 3,
    output: {
      total: '2.369 seconds',
      leastTotal: '0 ms',
      mostTotal: '5.1 seconds',
      longest: '2 seconds',
      capped: 'At retry 6',
      attempts: 7,
      rows: [
        { retry: 1, least: 0, most: 100, wait: 15, total: 15 },
        { retry: 2, least: 0, most: 200, wait: 15, total: 30 },
        { retry: 3, least: 0, most: 400, wait: 297, total: 327 },
        { retry: 4, least: 0, most: 800, wait: 385, total: 712 },
        { retry: 5, least: 0, most: 1600, wait: 1301, total: 2013 },
        { retry: 6, least: 0, most: 2000, wait: 356, total: 2369 },
      ],
      text: 'Retry 1: wait 15 ms (from 0 ms to 100 ms), 15 ms in all\nRetry 2: wait 15 ms (from 0 ms to 200 ms), 30 ms in all\nRetry 3: wait 297 ms (from 0 ms to 400 ms), 327 ms in all\nRetry 4: wait 385 ms (from 0 ms to 800 ms), 712 ms in all\nRetry 5: wait 1.301 seconds (from 0 ms to 1.6 seconds), 2.013 seconds in all\nRetry 6: wait 356 ms (from 0 ms to 2 seconds), 2.369 seconds in all',
    },
  },
  {
    values: { base: 250, factor: 1.5, cap: null, retries: 4, jitter: 'equal' },
    seed: 5,
    output: {
      total: '1.35 seconds',
      leastTotal: '1.016 seconds',
      mostTotal: '2.032 seconds',
      longest: '844 ms',
      capped: 'Never',
      attempts: 5,
      rows: [
        { retry: 1, least: 125, most: 250, wait: 208, total: 208 },
        { retry: 2, least: 188, most: 375, wait: 226, total: 434 },
        { retry: 3, least: 281, most: 563, wait: 377, total: 811 },
        { retry: 4, least: 422, most: 844, wait: 539, total: 1350 },
      ],
      text: 'Retry 1: wait 208 ms (from 125 ms to 250 ms), 208 ms in all\nRetry 2: wait 226 ms (from 188 ms to 375 ms), 434 ms in all\nRetry 3: wait 377 ms (from 281 ms to 563 ms), 811 ms in all\nRetry 4: wait 539 ms (from 422 ms to 844 ms), 1.35 seconds in all',
    },
  },
  {
    values: { base: 1000, cap: 20_000, retries: 5, jitter: 'decorrelated' },
    seed: 9,
    output: {
      total: '49.156 seconds',
      leastTotal: '5 seconds',
      mostTotal: '1 minute 12 seconds',
      longest: '20 seconds',
      capped: 'At retry 3',
      attempts: 6,
      rows: [
        { retry: 1, least: 1000, most: 3000, wait: 1954, total: 1954 },
        { retry: 2, least: 1000, most: 9000, wait: 2796, total: 4750 },
        { retry: 3, least: 1000, most: 20000, wait: 8321, total: 13071 },
        { retry: 4, least: 1000, most: 20000, wait: 16085, total: 29156 },
        { retry: 5, least: 1000, most: 20000, wait: 20000, total: 49156 },
      ],
      text: 'Retry 1: wait 1.954 seconds (from 1 second to 3 seconds), 1.954 seconds in all\nRetry 2: wait 2.796 seconds (from 1 second to 9 seconds), 4.75 seconds in all\nRetry 3: wait 8.321 seconds (from 1 second to 20 seconds), 13.071 seconds in all\nRetry 4: wait 16.085 seconds (from 1 second to 20 seconds), 29.156 seconds in all\nRetry 5: wait 20 seconds (from 1 second to 20 seconds), 49.156 seconds in all',
    },
  },
  {
    values: { base: 500, factor: 2, cap: 500, retries: 3, jitter: 'none' },
    output: {
      total: '1.5 seconds',
      leastTotal: '1.5 seconds',
      mostTotal: '1.5 seconds',
      longest: '500 ms',
      capped: 'At retry 1',
      attempts: 4,
      rows: [
        { retry: 1, least: 500, most: 500, wait: 500, total: 500 },
        { retry: 2, least: 500, most: 500, wait: 500, total: 1000 },
        { retry: 3, least: 500, most: 500, wait: 500, total: 1500 },
      ],
      text: 'Retry 1: wait 500 ms, 500 ms in all\nRetry 2: wait 500 ms, 1 second in all\nRetry 3: wait 500 ms, 1.5 seconds in all',
    },
  },
]
