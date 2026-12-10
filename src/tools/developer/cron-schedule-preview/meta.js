export default {
  slug: 'cron-schedule-preview',
  title: 'Cron schedule preview',
  description:
    'See the next dates and times a cron expression runs, in any time zone. Paste one expression or a whole crontab, with or without commands.',
  kind: 'transform',
  keywords: [
    'cron next run',
    'crontab next execution',
    'when does my cron run',
    'cron schedule calculator',
    'cron tester',
    'cron simulator',
    'crontab preview',
  ],
  related: ['cron-explainer', 'cron-generator', 'time-zone-converter', 'timestamp-to-date'],
  notice:
    'Cron runs by the clock of the machine it is on, so choose that time zone; servers are often set to UTC. On the night the clocks go forward, a time they skip is shown at the moment they jump; on the night they go back, a time that comes twice is shown the first time only. Schedulers differ on these two nights, and some do not know L, W, # or a seconds field.',
}
