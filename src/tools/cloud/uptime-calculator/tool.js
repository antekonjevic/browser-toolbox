// The downtime an uptime percentage allows.
import { spellDuration } from '#lib/time/durations.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'uptime', type: 'number', label: 'Uptime', default: 99.9, min: 0, max: 100, suffix: '%' },
]

export const outputs = [
  { id: 'day', label: 'Downtime a day' },
  { id: 'week', label: 'Downtime a week' },
  { id: 'month', label: 'Downtime a month (30 days)' },
  { id: 'quarter', label: 'Downtime a quarter (91 days)' },
  { id: 'year', label: 'Downtime a year (365 days)' },
  { id: 'down', label: 'Share of the time down', decimals: 6, suffix: '%' },
]

const DAY = 86_400

export function calculate({ uptime }) {
  if (uptime < 0 || uptime > 100) throw new ToolError('Uptime is a percentage from 0 to 100.')
  // Subtracting in millionths of a percent keeps 100 - 99.9 from becoming 0.0999999….
  const down = (100_000_000 - Math.round(uptime * 1_000_000)) / 1_000_000
  const allowed = (days) => spellDuration((days * DAY * down) / 100)
  return {
    day: allowed(1),
    week: allowed(7),
    month: allowed(30),
    quarter: allowed(91),
    year: allowed(365),
    down,
  }
}

export const examples = [
  {
    values: { uptime: 99.9 },
    results: {
      day: '1 minute 26.4 seconds',
      week: '10 minutes 4.8 seconds',
      month: '43 minutes 12 seconds',
      quarter: '2 hours 11 minutes 2.4 seconds',
      year: '8 hours 45 minutes 36 seconds',
      down: 0.1,
    },
  },
  {
    values: { uptime: 99.99 },
    results: {
      day: '8.64 seconds',
      week: '1 minute 0.48 seconds',
      month: '4 minutes 19.2 seconds',
      quarter: '13 minutes 6.24 seconds',
      year: '52 minutes 33.6 seconds',
      down: 0.01,
    },
  },
  {
    values: { uptime: 99.999 },
    results: {
      day: '0.864 seconds',
      week: '6.048 seconds',
      month: '25.92 seconds',
      quarter: '1 minute 18.624 seconds',
      year: '5 minutes 15.36 seconds',
      down: 0.001,
    },
  },
  {
    values: { uptime: 99.5 },
    results: {
      day: '7 minutes 12 seconds',
      week: '50 minutes 24 seconds',
      month: '3 hours 36 minutes',
      quarter: '10 hours 55 minutes 12 seconds',
      year: '1 day 19 hours 48 minutes',
      down: 0.5,
    },
  },
  {
    values: { uptime: 100 },
    results: {
      day: '0 seconds',
      week: '0 seconds',
      month: '0 seconds',
      quarter: '0 seconds',
      year: '0 seconds',
      down: 0,
    },
  },
  {
    values: { uptime: 95 },
    results: {
      day: '1 hour 12 minutes',
      week: '8 hours 24 minutes',
      month: '1 day 12 hours',
      quarter: '4 days 13 hours 12 minutes',
      year: '18 days 6 hours',
      down: 5,
    },
  },
]

export const invalid = [{ values: { uptime: 101 } }, { values: { uptime: -1 } }]
