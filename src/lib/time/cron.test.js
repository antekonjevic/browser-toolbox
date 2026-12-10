import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { CRON_FIELDS, cronFieldTable, describeCron, parseCron } from './cron.js'

const say = (text) => describeCron(parseCron(text))

describe('parseCron', () => {
  it('reads five fields into items', () => {
    expect(parseCron(' 0  9-17/2 1,15 jan MON ')).toEqual({
      reboot: false,
      fields: {
        minute: { text: '0', items: [{ kind: 'value', value: 0 }] },
        hour: { text: '9-17/2', items: [{ kind: 'step', from: 9, to: 17, step: 2 }] },
        dayOfMonth: {
          text: '1,15',
          items: [
            { kind: 'value', value: 1 },
            { kind: 'value', value: 15 },
          ],
        },
        month: { text: 'jan', items: [{ kind: 'value', value: 1 }] },
        dayOfWeek: { text: 'MON', items: [{ kind: 'value', value: 1 }] },
      },
    })
  })

  it('reads seconds first when there are six fields', () => {
    const { fields } = parseCron('*/10 * * * * *')
    expect(Object.keys(fields)).toEqual(CRON_FIELDS.map((field) => field.id))
    expect(fields.second.items).toEqual([{ kind: 'step', from: 0, to: 59, all: true, step: 10 }])
    expect(fields.minute.items).toEqual([{ kind: 'any' }])
  })

  it('reads stars, question marks, ranges and steps', () => {
    const item = (text) => parseCron(text).fields
    expect(item('* * ? * *').dayOfMonth.items).toEqual([{ kind: 'any' }])
    expect(item('*/1 * * * *').minute.items).toEqual([{ kind: 'any' }])
    expect(item('5/15 * * * *').minute.items).toEqual([{ kind: 'step', from: 5, to: 59, step: 15 }])
    expect(item('* * * * */2').dayOfWeek.items).toEqual([
      { kind: 'step', from: 0, to: 6, all: true, step: 2 },
    ])
    // A step through the week starts on Sunday, written 0 or 7, and ends on Saturday.
    expect(item('* * * * 1/2').dayOfWeek.items).toEqual([{ kind: 'step', from: 1, to: 6, step: 2 }])
    expect(item('* * * * 7/3').dayOfWeek.items).toEqual([{ kind: 'step', from: 0, to: 6, step: 3 }])
    expect(item('* * * * mon-sun').dayOfWeek.items).toEqual([{ kind: 'range', from: 1, to: 7 }])
    expect(item('* * * * sun-sat').dayOfWeek.items).toEqual([{ kind: 'range', from: 0, to: 6 }])
    expect(item('* * * dec *').month.items).toEqual([{ kind: 'value', value: 12 }])
  })

  it('reads the extras some schedulers add for days', () => {
    const { fields } = parseCron('0 0 L,lw,15W * 5L,2#1,mon#3')
    expect(fields.dayOfMonth.items).toEqual([
      { kind: 'last' },
      { kind: 'lastWeekday' },
      { kind: 'nearest', value: 15 },
    ])
    expect(fields.dayOfWeek.items).toEqual([
      { kind: 'lastDay', value: 5 },
      { kind: 'nth', value: 2, nth: 1 },
      { kind: 'nth', value: 1, nth: 3 },
    ])
  })

  it('knows the shorthand words', () => {
    expect(parseCron('@reboot')).toEqual({ reboot: true, fields: {} })
    expect(parseCron(' @REBOOT ').reboot).toBe(true)
    for (const [word, same] of [
      ['@yearly', '0 0 1 1 *'],
      ['@annually', '0 0 1 1 *'],
      ['@monthly', '0 0 1 * *'],
      ['@weekly', '0 0 * * 0'],
      ['@daily', '0 0 * * *'],
      ['@Midnight', '0 0 * * *'],
      ['@hourly', '0 * * * *'],
    ])
      expect(parseCron(word)).toEqual(parseCron(same))
  })

  it.each([
    ['', 'this has 0.'],
    ['* * * *', 'this has 4.'],
    ['* * * * * * *', 'this has 7.'],
    ['@often', 'this has 1.'],
    ['60 * * * *', 'The minute field goes from 0 to 59; this has 60.'],
    ['* 24 * * *', 'The hour field goes from 0 to 23; this has 24.'],
    ['* * 0 * *', 'The day of month field goes from 1 to 31; this has 0.'],
    ['* * * 13 *', 'The month field goes from 1 to 12; this has 13.'],
    ['* * * * 8', 'The day of week field goes from 0 to 7; this has 8.'],
    ['60 * * * * *', 'The second field goes from 0 to 59; this has 60.'],
    ['* * 32W * *', 'The day of month field goes from 1 to 31; this has 32.'],
    ['a * * * *', '\u{201c}a\u{201d} in the minute field is not something cron understands.'],
    ['1.5 * * * *', '\u{201c}1.5\u{201d} in the minute field is not something cron understands.'],
    ['-1 * * * *', '\u{201c}-1\u{201d} in the minute field is not something cron understands.'],
    ['1- * * * *', '\u{201c}1-\u{201d} in the minute field is not something cron understands.'],
    [
      '1-2-3 * * * *',
      '\u{201c}1-2-3\u{201d} in the minute field is not something cron understands.',
    ],
    ['* * * foo *', '\u{201c}foo\u{201d} in the month field is not something cron understands.'],
    [
      '* * * * 1#6',
      '\u{201c}1#6\u{201d} in the day of week field is not something cron understands.',
    ],
    [
      '* * L/2 * *',
      '\u{201c}L\u{201d} in the day of month field is not something cron understands.',
    ],
    ['L * * * *', '\u{201c}L\u{201d} in the minute field is not something cron understands.'],
    ['*/0 * * * *', 'needs a whole number of 1 or more after the slash.'],
    ['*/x * * * *', 'needs a whole number of 1 or more after the slash.'],
    ['1/ * * * *', 'needs a whole number of 1 or more after the slash.'],
    ['5-1 * * * *', 'The range 5-1 in the minute field runs backwards: write the lower end first.'],
    ['* * * * fri-mon', 'The range fri-mon in the day of week field runs backwards'],
    ['1,,2 * * * *', 'The minute field has a comma with nothing next to it.'],
    ['* , * * *', 'The hour field has a comma with nothing next to it.'],
  ])('refuses %j', (text, message) => {
    expect(() => parseCron(text)).toThrow(ToolError)
    expect(() => parseCron(text)).toThrow(message)
  })
})

describe('describeCron', () => {
  it.each([
    ['* * * * *', 'Every minute.'],
    ['*/1 * * * *', 'Every minute.'],
    ['*/5 * * * *', 'Every 5 minutes.'],
    ['0 * * * *', 'At minute 0 of every hour.'],
    ['15,45 * * * *', 'At minute 15 and 45 of every hour.'],
    ['* 9 * * *', 'Every minute of hour 9.'],
    ['0 0 * * *', 'At 00:00.'],
    ['0 0 ? * *', 'At 00:00.'],
    ['0 9,17 * * *', 'At 09:00 and 17:00.'],
    ['1,2,3 1,2,3 * * *', 'At minute 1, 2 and 3 of hour 1, 2 and 3.'],
    ['*/15 9-17 * * *', 'At every 15th minute of every hour from 9 through 17.'],
    ['0 */2 * * *', 'At minute 0 of every 2nd hour.'],
    ['0 */3 * * *', 'At minute 0 of every 3rd hour.'],
    ['0 */11 * * *', 'At minute 0 of every 11th hour.'],
    ['*/21 * * * *', 'Every 21 minutes.'],
    ['1-59/21 * * * *', 'At every 21st minute from 1 through 59 of every hour.'],
    ['5/15 * * * *', 'At every 15th minute from 5 through 59 of every hour.'],
    ['10-20/5 * * * *', 'At every 5th minute from 10 through 20 of every hour.'],
    ['30 9 * * 1-5', 'At 09:30, on Monday through Friday.'],
    ['0 22 * * mon-fri', 'At 22:00, on Monday through Friday.'],
    ['0 0 * * mon-sun', 'At 00:00, on Monday through Sunday.'],
    ['0 0 * * 0', 'At 00:00, on Sunday.'],
    ['0 0 * * 7', 'At 00:00, on Sunday.'],
    ['0 12 * * 6,0', 'At 12:00, on Saturday and Sunday.'],
    ['0 0 * * 1,3,5', 'At 00:00, on Monday, Wednesday and Friday.'],
    ['0 0 * * */2', 'At 00:00, on every 2nd day of the week.'],
    ['0 0 * * 5L', 'At 00:00, on the last Friday of the month.'],
    ['0 0 * * 2#1', 'At 00:00, on the first Tuesday of the month.'],
    ['0 0 * * mon#3', 'At 00:00, on the third Monday of the month.'],
    ['0 0 1 * *', 'At 00:00, on day 1 of the month.'],
    ['0 0 1,15 * *', 'At 00:00, on day 1 and 15 of the month.'],
    ['0 0 1-7 * *', 'At 00:00, on every day from 1 through 7 of the month.'],
    ['0 0 */2 * *', 'At 00:00, on every 2nd day of the month.'],
    ['0 0 3/5 * *', 'At 00:00, on every 5th day from 3 through 31 of the month.'],
    ['0 0 L * *', 'At 00:00, on the last day of the month.'],
    ['0 0 LW * *', 'At 00:00, on the last weekday of the month.'],
    ['0 0 15W * *', 'At 00:00, on the weekday nearest day 15 of the month.'],
    ['0 0 1 * 1', 'At 00:00, on day 1 of the month or on Monday (either one is enough).'],
    [
      '0 0 */2 * 1',
      'At 00:00, on every 2nd day of the month and on Monday (only on days that are both).',
    ],
    [
      '0 0 1-7 * */2',
      'At 00:00, on every day from 1 through 7 of the month and on every 2nd day of the week (only on days that are both).',
    ],
    ['0 0 1 1 *', 'At 00:00, on day 1 of the month, in January.'],
    ['59 23 31 12 *', 'At 23:59, on day 31 of the month, in December.'],
    ['0 0 * jan,jun *', 'At 00:00, in January and June.'],
    ['0 0 * 1-3 *', 'At 00:00, in every month from January through March.'],
    ['0 0 * */3 *', 'At 00:00, in every 3rd month.'],
    ['@reboot', 'Once, when the system starts.'],
    ['@weekly', 'At 00:00, on Sunday.'],
  ])('%s', (text, sentence) => {
    expect(say(text)).toBe(sentence)
  })

  it.each([
    ['* * * * * *', 'Every second.'],
    ['*/10 * * * * *', 'Every 10 seconds.'],
    ['30 * * * * *', 'At second 30 of every minute.'],
    ['5,10 * * * * *', 'At second 5 and 10 of every minute.'],
    ['0-10 * * * * *', 'At every second from 0 through 10 of every minute.'],
    ['0 0 12 * * *', 'At 12:00.'],
    ['0 */5 * * * *', 'Every 5 minutes.'],
    ['15 30 9 * * *', 'At 09:30:15.'],
    ['*/5 */10 * * * *', 'Every 5 seconds, every 10 minutes.'],
    ['* 0 9 * * *', 'Every second, at minute 0 of hour 9.'],
    ['15,45 0 9 * * *', 'At second 15 and 45, at minute 0 of hour 9.'],
    ['0 0-5 14 * * *', 'At every minute from 0 through 5 of hour 14.'],
  ])('with seconds: %s', (text, sentence) => {
    expect(say(text)).toBe(sentence)
  })

  it('lists clock times only while they are few', () => {
    expect(say('0,30 9,12,15 * * *')).toBe('At 09:00, 09:30, 12:00, 12:30, 15:00 and 15:30.')
    expect(say('0,20,40 9,12,15 * * *')).toBe('At minute 0, 20 and 40 of hour 9, 12 and 15.')
  })
})

describe('cronFieldTable', () => {
  it('lists the fields as they were written', () => {
    expect(cronFieldTable(parseCron('*/10 0 9 * jan mon'))).toBe(
      [
        'second        */10',
        'minute        0',
        'hour          9',
        'day of month  *',
        'month         jan',
        'day of week   mon',
      ].join('\n'),
    )
    expect(cronFieldTable(parseCron('0 9 * * *')).split('\n')).toHaveLength(5)
    expect(cronFieldTable(parseCron('@reboot'))).toBe('')
  })
})
