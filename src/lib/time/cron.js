// Cron expressions: reading the five fields (or six, with seconds first) and
// saying in words when they run.
import { ToolError } from '#toolkit/tool-error.js'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const short = (names) => names.map((name) => name.slice(0, 3).toLowerCase())

export const CRON_FIELDS = [
  { id: 'second', name: 'second', min: 0, max: 59 },
  { id: 'minute', name: 'minute', min: 0, max: 59 },
  { id: 'hour', name: 'hour', min: 0, max: 23 },
  { id: 'dayOfMonth', name: 'day of month', min: 1, max: 31 },
  { id: 'month', name: 'month', min: 1, max: 12, names: short(MONTHS), offset: 1 },
  // 0 and 7 are both Sunday.
  { id: 'dayOfWeek', name: 'day of week', min: 0, max: 7, names: short(DAYS), offset: 0 },
]

const MACROS = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

function readNumber(text, field) {
  const named = field.names?.indexOf(text.toLowerCase()) ?? -1
  const value = named >= 0 ? named + field.offset : /^\d+$/.test(text) ? Number(text) : NaN
  if (Number.isNaN(value)) {
    throw new ToolError(`“${text}” in the ${field.name} field is not something cron understands.`)
  }
  if (value < field.min || value > field.max) {
    throw new ToolError(
      `The ${field.name} field goes from ${field.min} to ${field.max}; this has ${value}.`,
    )
  }
  return value
}

function readItem(text, field) {
  const [, base, , stepText] = /^([^/]*)(\/(.*))?$/.exec(text)
  if (stepText !== undefined) {
    if (!/^[1-9]\d*$/.test(stepText)) {
      throw new ToolError(
        `“${text}” in the ${field.name} field needs a whole number of 1 or more after the slash.`,
      )
    }
  }
  const step = stepText === undefined ? null : Number(stepText)
  if (base === '*' || base === '?') {
    return step === null || step === 1
      ? { kind: 'any' }
      : {
          kind: 'step',
          from: field.min,
          to: field.id === 'dayOfWeek' ? 6 : field.max,
          all: true,
          step,
        }
  }
  if (step === null) {
    // The extras some schedulers add for days.
    if (field.id === 'dayOfMonth') {
      if (/^l$/i.test(base)) return { kind: 'last' }
      if (/^lw$/i.test(base)) return { kind: 'lastWeekday' }
      const nearest = /^(\d+)w$/i.exec(base)
      if (nearest) return { kind: 'nearest', value: readNumber(nearest[1], field) }
    }
    if (field.id === 'dayOfWeek') {
      const last = /^([0-7])l$/i.exec(base)
      if (last) return { kind: 'lastDay', value: Number(last[1]) }
      const nth = /^(\w+)#([1-5])$/.exec(base)
      if (nth) return { kind: 'nth', value: readNumber(nth[1], field), nth: Number(nth[2]) }
    }
  }
  const ends = base.split('-')
  if (ends.length === 2 && !ends.includes('')) {
    let [from, to] = ends.map((end) => readNumber(end, field))
    // mon-sun: a week that ends on Sunday.
    if (field.id === 'dayOfWeek' && to === 0 && from > 0) to = 7
    if (from > to) {
      throw new ToolError(
        `The range ${base} in the ${field.name} field runs backwards: write the lower end first.`,
      )
    }
    return step === null ? { kind: 'range', from, to } : { kind: 'step', from, to, step }
  }
  const value = readNumber(base, field)
  if (step === null) return { kind: 'value', value }
  // "5/15" starts at 5 and goes on to the end of the field. A week runs from Sunday, 0 or 7, to Saturday.
  return field.id === 'dayOfWeek'
    ? { kind: 'step', from: value % 7, to: 6, step }
    : { kind: 'step', from: value, to: field.max, step }
}

/**
 * Reads a cron expression into { fields, reboot }. `fields` maps each field id
 * (second only when six fields were given) to { text, items }, where an item
 * is one comma-separated part: any, value, range, step, or one of the day
 * extras (last, lastWeekday, nearest, lastDay, nth).
 */
export function parseCron(text) {
  const trimmed = text.trim()
  if (/^@reboot$/i.test(trimmed)) return { reboot: true, fields: {} }
  const words = (MACROS[trimmed.toLowerCase()] ?? trimmed).split(/\s+/)
  if (words.length !== 5 && words.length !== 6) {
    throw new ToolError(
      `A cron expression has 5 fields (minute, hour, day of month, month, day of week), or 6 with seconds first; this has ${trimmed === '' ? 0 : words.length}.`,
    )
  }
  const used = CRON_FIELDS.slice(6 - words.length)
  const fields = {}
  used.forEach((field, i) => {
    const parts = words[i].split(',')
    if (parts.includes('')) {
      throw new ToolError(`The ${field.name} field has a comma with nothing next to it.`)
    }
    fields[field.id] = { text: words[i], items: parts.map((part) => readItem(part, field)) }
  })
  return { reboot: false, fields }
}

const ordinal = (n) => {
  const tens = n % 100
  const ending = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
  return `${n}${ending}`
}
const NTH = ['first', 'second', 'third', 'fourth', 'fifth']
const list = (words) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
const two = (n) => String(n).padStart(2, '0')
const isAny = (field) => field.items.every((item) => item.kind === 'any')
const singles = (field) =>
  field.items.every((item) => item.kind === 'value') ? field.items.map((item) => item.value) : null

/**
 * The parts of a field in words. `unit` is what one value is called, `name`
 * writes a value, and plain values are gathered into one part ("minute 15 and 45").
 */
function pieces(field, unit, name = String) {
  const out = []
  const values = field.items.filter((item) => item.kind === 'value').map((item) => name(item.value))
  if (values.length > 0) out.push(unit.label ? `${unit.label} ${list(values)}` : list(values))
  const span = (item) => `from ${name(item.from)} through ${name(item.to)}`
  for (const item of field.items) {
    if (item.kind === 'any') out.push(`every ${unit.word}`)
    if (item.kind === 'range') {
      out.push(unit.range ? unit.range(item) : `every ${unit.word} ${span(item)}`)
    }
    if (item.kind === 'step') {
      out.push(`every ${ordinal(item.step)} ${unit.word}${item.all ? '' : ` ${span(item)}`}`)
    }
  }
  return out
}

function timePart({ second, minute, hour }) {
  const hours = singles(hour)
  const minutes = singles(minute)
  const seconds = second ? singles(second) : [0]
  // A handful of clock times read best as a list.
  if (hours && minutes && seconds?.length === 1 && hours.length * minutes.length <= 6) {
    const tail = seconds[0] === 0 ? '' : `:${two(seconds[0])}`
    return `At ${list(hours.flatMap((h) => minutes.map((m) => `${two(h)}:${two(m)}${tail}`)))}`
  }
  const everyN = (field) =>
    field.items.length === 1 && field.items[0].all ? field.items[0].step : 0
  const minuteWords = list(pieces(minute, { label: 'minute', word: 'minute' }))
  const hourWords = list(pieces(hour, { label: 'hour', word: 'hour' }))
  let clock
  if (isAny(minute) && isAny(hour)) clock = 'Every minute'
  else if (everyN(minute) && isAny(hour)) clock = `Every ${everyN(minute)} minutes`
  else if (isAny(minute)) clock = `Every minute of ${hourWords}`
  else clock = `At ${minuteWords} of ${hourWords}`
  if (!second || (seconds?.length === 1 && seconds[0] === 0)) return clock
  if (isAny(second))
    return clock === 'Every minute' ? 'Every second' : `Every second, ${lower(clock)}`
  const secondWords = everyN(second)
    ? `Every ${everyN(second)} seconds`
    : `At ${list(pieces(second, { label: 'second', word: 'second' }))}`
  if (clock !== 'Every minute') return `${secondWords}, ${lower(clock)}`
  return everyN(second) ? secondWords : `${secondWords} of every minute`
}

const lower = (text) => text[0].toLowerCase() + text.slice(1)
const dayName = (value) => DAYS[value % 7]
const monthName = (value) => MONTHS[value - 1]

function dayOfMonthPart(field) {
  const out = pieces(field, { label: 'day', word: 'day' })
  for (const item of field.items) {
    if (item.kind === 'last') out.push('the last day')
    if (item.kind === 'lastWeekday') out.push('the last weekday')
    if (item.kind === 'nearest') out.push(`the weekday nearest day ${item.value}`)
  }
  return `on ${list(out)} of the month`
}

function dayOfWeekPart(field) {
  const unit = {
    word: 'day of the week',
    range: ({ from, to }) => `${dayName(from)} through ${dayName(to)}`,
  }
  const out = pieces(field, unit, dayName)
  for (const item of field.items) {
    if (item.kind === 'lastDay') out.push(`the last ${dayName(item.value)} of the month`)
    if (item.kind === 'nth')
      out.push(`the ${NTH[item.nth - 1]} ${dayName(item.value)} of the month`)
  }
  return `on ${list(out)}`
}

// Whether a day has to match both day fields. Cron runs on a day that matches
// either the day of the month or the day of the week when both are set, but a
// field that starts with a star, such as the */2 of every second day, does not
// count as set: then a day has to match both.
export const daysMustBothMatch = ({ dayOfMonth, dayOfWeek }) =>
  /^[*?]/.test(dayOfMonth.text) || /^[*?]/.test(dayOfWeek.text)

/** One sentence that says when a parsed expression runs. */
export function describeCron({ reboot, fields }) {
  if (reboot) return 'Once, when the system starts.'
  const parts = [timePart(fields)]
  const onDate = !isAny(fields.dayOfMonth)
  const onDay = !isAny(fields.dayOfWeek)
  if (onDate && onDay) {
    const [date, day] = [dayOfMonthPart(fields.dayOfMonth), dayOfWeekPart(fields.dayOfWeek)]
    parts.push(
      daysMustBothMatch(fields)
        ? `${date} and ${day} (only on days that are both)`
        : `${date} or ${day} (either one is enough)`,
    )
  } else if (onDate) parts.push(dayOfMonthPart(fields.dayOfMonth))
  else if (onDay) parts.push(dayOfWeekPart(fields.dayOfWeek))
  if (!isAny(fields.month)) {
    parts.push(`in ${list(pieces(fields.month, { word: 'month' }, monthName))}`)
  }
  return `${parts.join(', ')}.`
}

/** The fields as they were read, one per line: "minute         0". */
export function cronFieldTable({ fields }) {
  return CRON_FIELDS.filter((field) => field.id in fields)
    .map((field) => `${field.name.padEnd(14)}${fields[field.id].text}`)
    .join('\n')
}
