export default {
  slug: 'kafka-partition-calculator',
  title: 'Kafka partition calculator',
  description:
    'Work out how many partitions a Kafka topic needs for a target throughput, and the replicas and disk space they take on each broker.',
  kind: 'calculate',
  keywords: [
    'kafka partitions',
    'number of partitions',
    'kafka topic sizing',
    'partition count',
    'kafka throughput',
    'replication factor',
    'kafka disk space',
    'kafka sizing',
  ],
  related: [
    'connection-pool-size-calculator',
    'rate-limit-calculator',
    'data-size-converter',
    'transfer-time-calculator',
  ],
  notice:
    "Uses the rule of thumb from Confluent's Kafka documentation: the target throughput divided by what one partition takes, for writing and for reading, whichever is more. Measure both on your own cluster. A megabyte here is 1,000,000 bytes, and disk is counted before compression.",
}
