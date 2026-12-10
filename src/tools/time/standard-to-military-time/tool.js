// 12-hour times as 24-hour (military) time.
import { eachLine } from '#lib/text/lines.js'
import { militaryTime, readClock } from '#lib/time/clock.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Standard times'
export const outputLabel = 'Military times'

export const options = [
  {
    id: 'style',
    type: 'segmented',
    label: 'Write as',
    data: [
      { value: 'plain', label: '1430' },
      { value: 'hours', label: '1430 hours' },
      { value: 'colon', label: '14:30' },
    ],
    default: 'plain',
  },
]

export const run = (input, { style }) =>
  eachLine(input, (line) => {
    const time = readClock(line)
    if (!time) {
      throw new ToolError(
        `“${line}” is not a time of day. Write it as 2:30 PM, 2pm, 12:05 AM or noon.`,
      )
    }
    return militaryTime(time, style === 'colon') + (style === 'hours' ? ' hours' : '')
  })

export const examples = [
  {
    input: '2:30 PM\n9:05 am\n12:00 AM\n12 PM\n11:59:59 p.m.',
    output: '1430\n0905\n0000\n1200\n235959',
  },
  {
    input: 'noon\n\nmidnight\n7pm',
    options: { style: 'hours' },
    output: '1200 hours\n\n0000 hours\n1900 hours',
  },
  {
    input: '2:30 PM\n1:02:03 AM\n14:30',
    options: { style: 'colon' },
    output: '14:30\n01:02:03\n14:30',
  },
]

export const invalid = ['half past two', '13 PM', '2:30 PM\n2:75 PM']
