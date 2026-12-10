// Pay by the hour, the day, the week, the month and the year, before tax.
import { ToolError } from '#toolkit/tool-error.js'
import { toCents } from './money.js'

/** The fields both salary tools share: how much of the year is worked. */
export const WORKING_TIME = [
  { id: 'hours', type: 'number', label: 'Hours a week', default: 40, min: 0, max: 168 },
  { id: 'weeks', type: 'number', label: 'Paid weeks a year', default: 52, min: 0, max: 53 },
  { id: 'days', type: 'number', label: 'Days a week', default: 5, min: 0, max: 7 },
]

/**
 * One week's pay as every other period. A month is a twelfth of the year.
 * `hour` and `year` are not rounded: one of them is what was typed in.
 */
export function payPeriods(week, { hours, weeks, days }) {
  for (const [value, name] of [
    [hours, 'The hours a week'],
    [weeks, 'The paid weeks a year'],
    [days, 'The days a week'],
  ]) {
    if (value === 0) throw new ToolError(`${name} must be above 0.`)
  }
  const year = week * weeks
  if (!Number.isFinite(year)) throw new ToolError('Those numbers are too large.')
  return {
    hour: week / hours,
    day: toCents(week / days),
    week: toCents(week),
    twoWeeks: toCents(week * 2),
    month: toCents(year / 12),
    year,
    hoursYear: hours * weeks,
  }
}
