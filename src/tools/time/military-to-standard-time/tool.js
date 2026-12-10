// 24-hour (military) times as 12-hour times with AM and PM.
import { eachLine } from '#lib/text/lines.js'
import { readClock, standardTime } from '#lib/time/clock.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Military times'
export const outputLabel = 'Standard times'

export const run = (input) =>
  eachLine(input, (line) => {
    const time = readClock(line)
    if (!time) {
      throw new ToolError(
        `“${line}” is not a time of day. Write it as 1430, 14:30, 0930 hours or 143015.`,
      )
    }
    return standardTime(time)
  })

export const examples = [
  {
    input: '1430\n0905\n0000\n1200\n235959',
    output: '2:30 PM\n9:05 AM\n12:00 AM\n12:00 PM\n11:59:59 PM',
  },
  { input: '1200 hours\n\n2400\n19:00\n1430Z', output: '12:00 PM\n\n12:00 AM\n7:00 PM\n2:30 PM' },
  { input: '14:30\n01:02:03\n930', output: '2:30 PM\n1:02:03 AM\n9:30 AM' },
]

export const invalid = ['2500', '1275', '1430\nquarter to nine']
