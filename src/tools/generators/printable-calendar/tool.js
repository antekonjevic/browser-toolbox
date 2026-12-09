import { MONTH_NAMES, monthWeeks, weekdayNames } from '#lib/time/calendar.js'

export const fields = [
  {
    id: 'view',
    type: 'segmented',
    label: 'Calendar for',
    data: [
      { value: 'month', label: 'One month' },
      { value: 'year', label: 'A whole year' },
    ],
    default: 'month',
  },
  {
    id: 'weekStart',
    type: 'segmented',
    label: 'Week starts on',
    data: [
      { value: 'monday', label: 'Monday' },
      { value: 'sunday', label: 'Sunday' },
    ],
    default: 'monday',
  },
  {
    id: 'month',
    type: 'select',
    label: 'Month',
    data: [
      { value: 'current', label: 'The current month' },
      ...MONTH_NAMES.map((label, index) => ({ value: String(index + 1), label })),
    ],
    default: 'current',
    show: (values) => values.view === 'month',
  },
  {
    id: 'year',
    type: 'number',
    label: 'Year',
    description: 'Leave empty for the current year.',
    min: 1583,
    max: 9999,
    integer: true,
    optional: true,
    default: null,
  },
  {
    id: 'paper',
    type: 'select',
    label: 'Paper',
    data: [
      { value: 'a4', label: 'A4' },
      { value: 'letter', label: 'US Letter' },
    ],
    default: 'a4',
  },
]

/**
 * The calendar as data for the page to draw: its title, the weekday names,
 * and for each month its weeks. A month is printed in landscape, a year in
 * portrait with its twelve months on one page.
 */
export function build({ view, weekStart, month, year, paper }, random, now) {
  const calendarYear = year ?? now.getFullYear()
  const firstWeekday = weekStart === 'sunday' ? 0 : 1
  const oneMonth = month === 'current' ? now.getMonth() : Number(month) - 1
  const numbers = view === 'year' ? MONTH_NAMES.map((_, index) => index) : [oneMonth]
  return {
    view,
    title: view === 'year' ? String(calendarYear) : `${MONTH_NAMES[oneMonth]} ${calendarYear}`,
    weekdays: weekdayNames(firstWeekday),
    months: numbers.map((number) => ({
      name: MONTH_NAMES[number],
      weeks: monthWeeks(calendarYear, number, firstWeekday),
    })),
    page: `${paper === 'letter' ? 'letter' : 'A4'} ${view === 'year' ? 'portrait' : 'landscape'}`,
  }
}

export const examples = [
  {
    values: { month: '2', year: 2028 },
    output: {
      view: 'month',
      title: 'February 2028',
      weekdays: [
        { long: 'Monday', short: 'Mon' },
        { long: 'Tuesday', short: 'Tue' },
        { long: 'Wednesday', short: 'Wed' },
        { long: 'Thursday', short: 'Thu' },
        { long: 'Friday', short: 'Fri' },
        { long: 'Saturday', short: 'Sat' },
        { long: 'Sunday', short: 'Sun' },
      ],
      months: [
        {
          name: 'February',
          weeks: [
            [null, 1, 2, 3, 4, 5, 6],
            [7, 8, 9, 10, 11, 12, 13],
            [14, 15, 16, 17, 18, 19, 20],
            [21, 22, 23, 24, 25, 26, 27],
            [28, 29, null, null, null, null, null],
          ],
        },
      ],
      page: 'A4 landscape',
    },
  },
  {
    values: { view: 'year', year: 2027, weekStart: 'sunday', paper: 'letter' },
    includes: { view: 'year', title: '2027', page: 'letter portrait' },
  },
  {
    values: {},
    now: '2026-07-15T12:00:00Z',
    includes: { title: 'July 2026', page: 'A4 landscape' },
  },
  { values: { view: 'year' }, now: '2026-07-15T12:00:00Z', includes: { title: '2026' } },
]
