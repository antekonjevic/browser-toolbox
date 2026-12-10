export default {
  slug: 'rate-limit-calculator',
  title: 'Rate limit calculator',
  description:
    'Turn a rate limit such as 100 requests a minute into requests per second, hour and day, the gap between requests and the time a job takes.',
  kind: 'calculate',
  keywords: [
    'api rate limit',
    'requests per second',
    'requests per minute',
    'rps calculator',
    'throttle',
    'rate limit converter',
    'delay between requests',
    'quota',
  ],
  related: [
    'exponential-backoff-visualizer',
    'uptime-calculator',
    'transfer-time-calculator',
    'connection-pool-size-calculator',
  ],
  notice:
    'Counts requests spread evenly over the time. A limit that allows bursts lets the first ones through sooner, and the whole job takes about as long.',
}
