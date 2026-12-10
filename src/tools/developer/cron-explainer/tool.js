import { cronFieldTable, describeCron, parseCron } from '#lib/time/cron.js'

export const inputLabel = 'Cron expression'
export const outputLabel = 'Meaning'

export function run(input) {
  const cron = parseCron(input)
  const meaning = describeCron(cron)
  return cron.reboot ? meaning : `${meaning}\n\n${cronFieldTable(cron)}`
}

export const examples = [
  {
    input: '0 9 * * 1-5',
    output:
      'At 09:00, on Monday through Friday.\n\nminute        0\nhour          9\nday of month  *\nmonth         *\nday of week   1-5',
  },
  {
    input: '*/15 * * * *',
    output:
      'Every 15 minutes.\n\nminute        */15\nhour          *\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '30 2 1,15 * *',
    output:
      'At 02:30, on day 1 and 15 of the month.\n\nminute        30\nhour          2\nday of month  1,15\nmonth         *\nday of week   *',
  },
  {
    input: '15,45 8-17 * * mon-fri',
    output:
      'At minute 15 and 45 of every hour from 8 through 17, on Monday through Friday.\n\nminute        15,45\nhour          8-17\nday of month  *\nmonth         *\nday of week   mon-fri',
  },
  {
    input: '0 0 13 * 5',
    output:
      'At 00:00, on day 13 of the month or on Friday (either one is enough).\n\nminute        0\nhour          0\nday of month  13\nmonth         *\nday of week   5',
  },
  {
    input: '0 22 L * *',
    output:
      'At 22:00, on the last day of the month.\n\nminute        0\nhour          22\nday of month  L\nmonth         *\nday of week   *',
  },
  {
    input: '0 12 15W jan-mar *',
    output:
      'At 12:00, on the weekday nearest day 15 of the month, in every month from January through March.\n\nminute        0\nhour          12\nday of month  15W\nmonth         jan-mar\nday of week   *',
  },
  {
    input: '0 8 * */3 1#2,5L',
    output:
      'At 08:00, on the second Monday of the month and the last Friday of the month, in every 3rd month.\n\nminute        0\nhour          8\nday of month  *\nmonth         */3\nday of week   1#2,5L',
  },
  {
    input: '*/10 * * * * *',
    output:
      'Every 10 seconds.\n\nsecond        */10\nminute        *\nhour          *\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '30 0 9 * * *',
    output:
      'At 09:00:30.\n\nsecond        30\nminute        0\nhour          9\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '15 5/20 * * * *',
    output:
      'At second 15, at every 20th minute from 5 through 59 of every hour.\n\nsecond        15\nminute        5/20\nhour          *\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '* * * * * *',
    output:
      'Every second.\n\nsecond        *\nminute        *\nhour          *\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '* 0 0 * * *',
    output:
      'Every second, at minute 0 of hour 0.\n\nsecond        *\nminute        0\nhour          0\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '10-20,45 */2 3 * * *',
    output:
      'At second 45 and every second from 10 through 20, at every 2nd minute of hour 3.\n\nsecond        10-20,45\nminute        */2\nhour          3\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '* 9 LW * *',
    output:
      'Every minute of hour 9, on the last weekday of the month.\n\nminute        *\nhour          9\nday of month  LW\nmonth         *\nday of week   *',
  },
  {
    input: '0-30/5 0-20/2 */2 * */2',
    output:
      'At every 5th minute from 0 through 30 of every 2nd hour from 0 through 20, on every 2nd day of the month and on every 2nd day of the week (only on days that are both).\n\nminute        0-30/5\nhour          0-20/2\nday of month  */2\nmonth         *\nday of week   */2',
  },
  {
    input: '0 0 1-7 * 0',
    output:
      'At 00:00, on every day from 1 through 7 of the month or on Sunday (either one is enough).\n\nminute        0\nhour          0\nday of month  1-7\nmonth         *\nday of week   0',
  },
  {
    input: '5 * * * *',
    output:
      'At minute 5 of every hour.\n\nminute        5\nhour          *\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '0 1,2,3,4 * * *',
    output:
      'At 01:00, 02:00, 03:00 and 04:00.\n\nminute        0\nhour          1,2,3,4\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '0,10,20,30,40,50,55 9 * * *',
    output:
      'At minute 0, 10, 20, 30, 40, 50 and 55 of hour 9.\n\nminute        0,10,20,30,40,50,55\nhour          9\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '23 0 * * *,6',
    output:
      'At 00:23, on Saturday and every day of the week.\n\nminute        23\nhour          0\nday of month  *\nmonth         *\nday of week   *,6',
  },
  {
    input: '0 0 11,12,13,21,22,23 * * *',
    output:
      'At 11:00, 12:00, 13:00, 21:00, 22:00 and 23:00.\n\nsecond        0\nminute        0\nhour          11,12,13,21,22,23\nday of month  *\nmonth         *\nday of week   *',
  },
  {
    input: '@weekly',
    output:
      'At 00:00, on Sunday.\n\nminute        0\nhour          0\nday of month  *\nmonth         *\nday of week   0',
  },
  { input: '@reboot', output: 'Once, when the system starts.' },
]

export const invalid = [
  '* * * *',
  '60 * * * *',
  '*/0 * * * *',
  '* * * * 1-x',
  '5-1 * * * *',
  '1,,2 * * * *',
  '0 0 32W * *',
  '0 0 * * 9#1',
  'every day at noon',
]
