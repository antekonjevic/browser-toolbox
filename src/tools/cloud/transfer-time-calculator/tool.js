// How long an amount of data takes at a connection speed.
import { clockDuration, spellDuration } from '#lib/time/durations.js'
import { DATA_SIZE } from '#lib/units/tables.js'
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

const BITS = Object.fromEntries(DATA_SIZE.map((unit) => [unit.id, unit.size]))
const choice = (id, label) => ({ value: id, label })

export const inputs = [
  { id: 'size', type: 'number', label: 'File size', default: 1, min: 0 },
  {
    id: 'sizeUnit',
    type: 'select',
    label: 'Size in',
    data: [
      choice('kb', 'Kilobytes (kB)'),
      choice('mb', 'Megabytes (MB)'),
      choice('gb', 'Gigabytes (GB)'),
      choice('tb', 'Terabytes (TB)'),
      choice('mib', 'Mebibytes (MiB)'),
      choice('gib', 'Gibibytes (GiB)'),
      choice('tib', 'Tebibytes (TiB)'),
    ],
    default: 'gb',
  },
  { id: 'speed', type: 'number', label: 'Speed', default: 100, min: 0 },
  {
    id: 'speedUnit',
    type: 'select',
    label: 'Speed in',
    data: [
      choice('kbit', 'Kilobits per second (kbps)'),
      choice('mbit', 'Megabits per second (Mbps)'),
      choice('gbit', 'Gigabits per second (Gbps)'),
      choice('kb', 'Kilobytes per second (kB/s)'),
      choice('mb', 'Megabytes per second (MB/s)'),
      choice('mib', 'Mebibytes per second (MiB/s)'),
    ],
    default: 'mbit',
  },
]

export const outputs = [
  { id: 'time', label: 'Transfer time' },
  { id: 'clock', label: 'As hours:minutes:seconds' },
  { id: 'seconds', label: 'In seconds', decimals: 1 },
  { id: 'rate', label: 'Speed in megabytes', decimals: 3, suffix: ' MB/s' },
  { id: 'hour', label: 'Data in an hour', decimals: 2, suffix: ' GB' },
]

export function calculate({ size, sizeUnit, speed, speedUnit }) {
  if (speed <= 0) throw new ToolError('Enter a speed above 0.')
  const bitsPerSecond = speed * BITS[speedUnit]
  const seconds = finite((size * BITS[sizeUnit]) / bitsPerSecond)
  return {
    // Whole seconds once it takes a minute; tenths below that.
    time: spellDuration(seconds >= 60 ? Math.round(seconds) : Math.round(seconds * 10) / 10),
    clock: clockDuration(seconds),
    seconds,
    rate: bitsPerSecond / BITS.mb,
    hour: (bitsPerSecond * 3600) / BITS.gb,
  }
}

export const examples = [
  {
    values: { size: 1, sizeUnit: 'gb', speed: 100, speedUnit: 'mbit' },
    results: { time: '1 minute 20 seconds', clock: '0:01:20', seconds: 80, rate: 12.5, hour: 45 },
  },
  {
    values: { size: 4.7, sizeUnit: 'gib', speed: 20, speedUnit: 'mbit' },
    results: {
      time: '33 minutes 39 seconds',
      clock: '0:33:39',
      seconds: 2018.63462912,
      rate: 2.5,
      hour: 9,
    },
  },
  {
    values: { size: 500, sizeUnit: 'mb', speed: 1, speedUnit: 'gbit' },
    results: { time: '4 seconds', clock: '0:00:04', seconds: 4, rate: 125, hour: 450 },
  },
  {
    values: { size: 2, sizeUnit: 'tb', speed: 30, speedUnit: 'mb' },
    results: {
      time: '18 hours 31 minutes 7 seconds',
      clock: '18:31:07',
      seconds: 66666.66666666667,
      rate: 30,
      hour: 108,
    },
  },
  {
    values: { size: 3, sizeUnit: 'mb', speed: 56, speedUnit: 'kbit' },
    results: {
      time: '7 minutes 9 seconds',
      clock: '0:07:09',
      seconds: 428.57142857142856,
      rate: 0.007,
      hour: 0.0252,
    },
  },
]

export const invalid = [{ values: { speed: 0 } }, { values: { speed: -10 } }]
