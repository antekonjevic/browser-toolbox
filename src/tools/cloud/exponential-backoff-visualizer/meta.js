export default {
  slug: 'exponential-backoff-visualizer',
  title: 'Exponential backoff visualizer',
  description:
    'See how long each retry waits with exponential backoff, a maximum wait and full, equal or decorrelated jitter, and the time all retries take.',
  kind: 'custom',
  keywords: [
    'exponential backoff',
    'retry delay',
    'backoff calculator',
    'jitter',
    'full jitter',
    'decorrelated jitter',
    'retry policy',
    'retry schedule',
    'backoff with jitter',
  ],
  related: [
    'rate-limit-calculator',
    'uptime-calculator',
    'duration-calculator',
    'connection-pool-size-calculator',
  ],
  notice:
    'Retry 1 waits the first wait, and each retry after it that many times longer, up to the longest wait. The kinds of jitter are the ones the AWS Architecture Blog compares in “Exponential Backoff And Jitter”. The time the attempts themselves take is not counted.',
}
