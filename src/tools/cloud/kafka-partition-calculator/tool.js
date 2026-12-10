// The partitions a Kafka topic needs for a target throughput, and what they cost the brokers.
import { dataText } from '#lib/cloud/amounts.js'
import { ToolError } from '#toolkit/tool-error.js'

const RATE = { min: 0, suffix: ' MB/s' }

export const inputs = [
  { id: 'target', type: 'number', label: 'Target throughput', default: 100, ...RATE },
  { id: 'growth', type: 'number', label: 'Growth to plan for', default: 0, min: 0, suffix: '%' },
  { id: 'produce', type: 'number', label: 'Written to a partition', default: 10, ...RATE },
  { id: 'consume', type: 'number', label: 'Read from a partition', default: 20, ...RATE },
  {
    id: 'consumers',
    type: 'number',
    label: 'Consumers in a group',
    default: 1,
    min: 1,
    integer: true,
  },
  {
    id: 'replication',
    type: 'number',
    label: 'Replication factor',
    default: 3,
    min: 1,
    integer: true,
  },
  { id: 'brokers', type: 'number', label: 'Brokers', default: 3, min: 1, integer: true },
  { id: 'retention', type: 'number', label: 'Retention', default: 7, min: 0, suffix: ' days' },
]

export const outputs = [
  { id: 'partitions', label: 'Partitions' },
  { id: 'forProducing', label: 'Needed for producing' },
  { id: 'forConsuming', label: 'Needed for consuming' },
  { id: 'replicas', label: 'Partition replicas' },
  { id: 'perBroker', label: 'Replicas on each broker', decimals: 1 },
  { id: 'leaders', label: 'Leaders on each broker', decimals: 1 },
  { id: 'disk', label: 'Disk for the retention' },
  { id: 'brokerDisk', label: 'Disk on each broker' },
  { id: 'reason', label: 'What decides the number', wide: true },
]

const DAY = 86_400

function reasonText({ partitions, forProducing, forConsuming, consumers }) {
  if (partitions === consumers && consumers > Math.max(forProducing, forConsuming)) {
    return `The consumer group: each of its ${consumers} consumers needs a partition of its own, more than the throughput asks for.`
  }
  if (forProducing === forConsuming) {
    return `Producing and consuming alike: both need ${partitions} ${partitions === 1 ? 'partition' : 'partitions'}.`
  }
  return forProducing > forConsuming
    ? `Producing: writing is slower than reading here, and it needs ${forProducing} partitions.`
    : `Consuming: reading is slower than writing here, and it needs ${forConsuming} partitions.`
}

export function calculate(values) {
  const { target, growth, produce, consume, consumers, replication, brokers, retention } = values
  if (produce <= 0 || consume <= 0) {
    throw new ToolError(
      'Enter how much one partition takes when writing and when reading: numbers above 0.',
    )
  }
  if (replication > brokers) {
    throw new ToolError(
      `A replication factor of ${replication} needs at least ${replication} brokers: every copy of a partition is on another broker.`,
    )
  }
  const planned = target * (1 + growth / 100)
  // Rounded before rounding up, so that 0.1 + 0.2 MB/s over 0.1 is 3 partitions and not 4.
  const needed = (rate) => Math.max(1, Math.ceil(Number((planned / rate).toFixed(9))))
  const forProducing = needed(produce)
  const forConsuming = needed(consume)
  const partitions = Math.max(forProducing, forConsuming, consumers)
  const replicas = partitions * replication
  const megabytes = planned * DAY * retention * replication
  return {
    partitions,
    forProducing,
    forConsuming,
    replicas,
    perBroker: replicas / brokers,
    leaders: partitions / brokers,
    disk: dataText(megabytes),
    brokerDisk: dataText(megabytes / brokers),
    reason: reasonText({ partitions, forProducing, forConsuming, consumers }),
  }
}

const BASE = { growth: 0, consumers: 1, replication: 3, brokers: 3, retention: 7 }

export const examples = [
  {
    values: { ...BASE, target: 100, produce: 10, consume: 20 },
    results: {
      partitions: 10,
      forProducing: 10,
      forConsuming: 5,
      replicas: 30,
      perBroker: 10,
      leaders: 3.3333333333333335,
      disk: '181.4 TB',
      brokerDisk: '60.5 TB',
      reason: 'Producing: writing is slower than reading here, and it needs 10 partitions.',
    },
  },
  {
    values: { ...BASE, target: 50, produce: 25, consume: 5, growth: 100 },
    results: {
      partitions: 20,
      forProducing: 4,
      forConsuming: 20,
      replicas: 60,
      perBroker: 20,
      leaders: 6.666666666666667,
      disk: '181.4 TB',
      brokerDisk: '60.5 TB',
      reason: 'Consuming: reading is slower than writing here, and it needs 20 partitions.',
    },
  },
  {
    values: { ...BASE, target: 5, produce: 10, consume: 20, consumers: 12 },
    results: {
      partitions: 12,
      forProducing: 1,
      forConsuming: 1,
      replicas: 36,
      perBroker: 12,
      leaders: 4,
      disk: '9.1 TB',
      brokerDisk: '3 TB',
      reason:
        'The consumer group: each of its 12 consumers needs a partition of its own, more than the throughput asks for.',
    },
  },
  {
    values: { ...BASE, target: 600, produce: 30, consume: 30, brokers: 6, retention: 3 },
    results: {
      partitions: 20,
      forProducing: 20,
      forConsuming: 20,
      replicas: 60,
      perBroker: 10,
      leaders: 3.3333333333333335,
      disk: '466.6 TB',
      brokerDisk: '77.8 TB',
      reason: 'Producing and consuming alike: both need 20 partitions.',
    },
  },
  {
    values: { ...BASE, target: 0.3, produce: 0.1, consume: 1, replication: 1, brokers: 1 },
    results: {
      partitions: 3,
      forProducing: 3,
      forConsuming: 1,
      replicas: 3,
      perBroker: 3,
      leaders: 3,
      disk: '181.4 GB',
      brokerDisk: '181.4 GB',
      reason: 'Producing: writing is slower than reading here, and it needs 3 partitions.',
    },
  },
  {
    values: { ...BASE, target: 2000, produce: 40, consume: 50, growth: 50, brokers: 12 },
    results: {
      partitions: 75,
      forProducing: 75,
      forConsuming: 60,
      replicas: 225,
      perBroker: 18.75,
      leaders: 6.25,
      disk: '5.4 PB',
      brokerDisk: '453.6 TB',
      reason: 'Producing: writing is slower than reading here, and it needs 75 partitions.',
    },
  },
  {
    values: { ...BASE, target: 8, produce: 10, consume: 10 },
    results: {
      partitions: 1,
      forProducing: 1,
      forConsuming: 1,
      replicas: 3,
      perBroker: 1,
      leaders: 0.3333333333333333,
      disk: '14.5 TB',
      brokerDisk: '4.8 TB',
      reason: 'Producing and consuming alike: both need 1 partition.',
    },
  },
]

export const invalid = [
  { values: { replication: 4, brokers: 3 } },
  { values: { produce: 0 } },
  { values: { consume: 0 } },
]
