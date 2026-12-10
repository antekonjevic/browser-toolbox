// Discord timestamps: <t:1796765400:R> in a message shows every reader the
// moment in their own time zone.
import { relativeTime } from '#lib/time/relative.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'when',
    type: 'datetime',
    label: 'Date and time, in your time zone',
    default: '',
    description: 'Leave it empty for the current time.',
    wide: true,
  },
]

const format = (options) => (date) => new Intl.DateTimeFormat('en-US', options).format(date)

// The styles Discord knows, with how each is shown to an English-speaking reader.
const STYLES = [
  ['t', 'Short time', format({ timeStyle: 'short' })],
  ['T', 'Long time', format({ timeStyle: 'medium' })],
  ['d', 'Short date', format({ month: '2-digit', day: '2-digit', year: 'numeric' })],
  ['D', 'Long date', format({ dateStyle: 'long' })],
  ['f', 'Date and time', format({ dateStyle: 'long', timeStyle: 'short' })],
  ['F', 'Day, date and time', format({ dateStyle: 'full', timeStyle: 'short' })],
  // Compared in whole seconds, as the code is: the current time is "now", not "1 second ago".
  [
    'R',
    'Relative',
    (date, now) => relativeTime(date.getTime() / 1000, Math.floor(now.getTime() / 1000) * 1000),
  ],
]

/** The code for each style, with a preview in the viewer's own time zone. */
export function build({ when }, _random, now) {
  // "2026-12-08T21:30" without a zone is read as local time, which is what the field holds.
  const date = when ? new Date(when) : now
  if (Number.isNaN(date.getTime())) throw new ToolError('This is not a date and time.')
  const seconds = Math.floor(date.getTime() / 1000)
  return {
    seconds,
    styles: STYLES.map(([style, name, preview]) => ({
      style,
      name,
      code: `<t:${seconds}:${style}>`,
      preview: preview(new Date(seconds * 1000), now).replace(/\u202f/g, ' '),
    })),
  }
}

export const examples = [
  {
    values: { when: '2026-12-24T18:30' },
    now: '2026-12-08T12:00:00Z',
    output: {
      seconds: 1798137000,
      styles: [
        { style: 't', name: 'Short time', code: '<t:1798137000:t>', preview: '6:30 PM' },
        { style: 'T', name: 'Long time', code: '<t:1798137000:T>', preview: '6:30:00 PM' },
        { style: 'd', name: 'Short date', code: '<t:1798137000:d>', preview: '12/24/2026' },
        { style: 'D', name: 'Long date', code: '<t:1798137000:D>', preview: 'December 24, 2026' },
        {
          style: 'f',
          name: 'Date and time',
          code: '<t:1798137000:f>',
          preview: 'December 24, 2026 at 6:30 PM',
        },
        {
          style: 'F',
          name: 'Day, date and time',
          code: '<t:1798137000:F>',
          preview: 'Thursday, December 24, 2026 at 6:30 PM',
        },
        { style: 'R', name: 'Relative', code: '<t:1798137000:R>', preview: 'in 2 weeks' },
      ],
    },
  },
  {
    values: {},
    now: '2026-12-08T12:00:30.900Z',
    output: {
      seconds: 1796731230,
      styles: [
        { style: 't', name: 'Short time', code: '<t:1796731230:t>', preview: '12:00 PM' },
        { style: 'T', name: 'Long time', code: '<t:1796731230:T>', preview: '12:00:30 PM' },
        { style: 'd', name: 'Short date', code: '<t:1796731230:d>', preview: '12/08/2026' },
        { style: 'D', name: 'Long date', code: '<t:1796731230:D>', preview: 'December 8, 2026' },
        {
          style: 'f',
          name: 'Date and time',
          code: '<t:1796731230:f>',
          preview: 'December 8, 2026 at 12:00 PM',
        },
        {
          style: 'F',
          name: 'Day, date and time',
          code: '<t:1796731230:F>',
          preview: 'Tuesday, December 8, 2026 at 12:00 PM',
        },
        { style: 'R', name: 'Relative', code: '<t:1796731230:R>', preview: 'now' },
      ],
    },
  },
]

export const invalid = [{ values: { when: 'tomorrow' } }]
