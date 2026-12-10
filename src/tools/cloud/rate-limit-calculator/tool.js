// A rate limit in every unit of time, and what it means for a job and for the workers that share it.
import { waitText } from '#lib/cloud/amounts.js'
import { ToolError } from '#toolkit/tool-error.js'

const SECONDS = { second: 1, minute: 60, hour: 3600, day: 86_400 }

export const inputs = [
  { id: 'limit', type: 'number', label: 'Requests allowed', default: 100, min: 0 },
  { id: 'every', type: 'number', label: 'In every', default: 1, min: 0 },
  {
    id: 'unit',
    type: 'select',
    label: 'Unit of time',
    data: [
      { value: 'second', label: 'Seconds' },
      { value: 'minute', label: 'Minutes' },
      { value: 'hour', label: 'Hours' },
      { value: 'day', label: 'Days' },
    ],
    default: 'minute',
  },
  {
    id: 'workers',
    type: 'number',
    label: 'Workers sharing it',
    default: 1,
    min: 1,
    integer: true,
  },
  { id: 'job', type: 'number', label: 'Requests to send', default: 10_000, min: 0 },
]

const RATE = { significant: 4 }

export const outputs = [
  { id: 'second', label: 'Requests a second', ...RATE },
  { id: 'minute', label: 'Requests a minute', ...RATE },
  { id: 'hour', label: 'Requests an hour', ...RATE },
  { id: 'day', label: 'Requests a day', ...RATE },
  { id: 'gap', label: 'Time between two requests' },
  { id: 'workerGap', label: 'Time between two requests of one worker' },
  { id: 'jobTime', label: 'Time to send the requests' },
]

export function calculate({ limit, every, unit, workers, job }) {
  if (limit <= 0) throw new ToolError('Enter how many requests are allowed: a number above 0.')
  if (every <= 0) throw new ToolError('Enter the length of the time window: a number above 0.')
  const second = limit / (every * SECONDS[unit])
  return {
    second,
    minute: second * 60,
    hour: second * 3600,
    day: second * 86_400,
    gap: waitText(1 / second),
    workerGap: waitText(workers / second),
    jobTime: waitText(job / second),
  }
}

export const examples = [
  {
    values: { limit: 100, every: 1, unit: 'minute', workers: 1, job: 10_000 },
    results: {
      second: 1.6666666666666667,
      minute: 100,
      hour: 6000,
      day: 144000,
      gap: '600 ms',
      workerGap: '600 ms',
      jobTime: '1 hour 40 minutes',
    },
  },
  {
    values: { limit: 5000, every: 1, unit: 'hour', workers: 4, job: 20_000 },
    results: {
      second: 1.3888888888888888,
      minute: 83.33333333333333,
      hour: 5000,
      day: 120000,
      gap: '720 ms',
      workerGap: '2.88 seconds',
      jobTime: '4 hours',
    },
  },
  {
    values: { limit: 10, every: 1, unit: 'second', workers: 3, job: 0 },
    results: {
      second: 10,
      minute: 600,
      hour: 36000,
      day: 864000,
      gap: '100 ms',
      workerGap: '300 ms',
      jobTime: '0 ms',
    },
  },
  {
    values: { limit: 2000, every: 1, unit: 'second', workers: 8, job: 1_000_000 },
    results: {
      second: 2000,
      minute: 120000,
      hour: 7200000,
      day: 172800000,
      gap: '0.5 ms',
      workerGap: '4 ms',
      jobTime: '8 minutes 20 seconds',
    },
  },
  {
    values: { limit: 500, every: 15, unit: 'minute', workers: 2, job: 1200 },
    results: {
      second: 0.5555555555555556,
      minute: 33.333333333333336,
      hour: 2000,
      day: 48000,
      gap: '1.8 seconds',
      workerGap: '3.6 seconds',
      jobTime: '36 minutes',
    },
  },
  {
    values: { limit: 1000, every: 1, unit: 'day', workers: 1, job: 250 },
    results: {
      second: 0.011574074074074073,
      minute: 0.6944444444444444,
      hour: 41.666666666666664,
      day: 1000,
      gap: '1 minute 26.4 seconds',
      workerGap: '1 minute 26.4 seconds',
      jobTime: '6 hours',
    },
  },
]

export const invalid = [{ values: { limit: 0 } }, { values: { every: 0 } }]
