export default {
  slug: 'cache-hit-ratio-calculator',
  title: 'CDN cache hit ratio calculator',
  description:
    'Work out a cache hit ratio from hits and misses, and how many requests a higher ratio would keep away from the origin server.',
  kind: 'calculate',
  keywords: [
    'cache hit ratio',
    'cache hit rate',
    'cdn cache',
    'cache miss ratio',
    'origin requests',
    'cloudflare cache ratio',
    'cloudfront cache hit',
    'offload',
  ],
  related: [
    'rate-limit-calculator',
    'percentage-calculator',
    'uptime-calculator',
    'connection-pool-size-calculator',
  ],
  notice:
    'The ratio is hits divided by hits plus misses. Count requests for the request hit ratio, or enter bytes for the byte hit ratio. Leave out requests the cache is told never to keep, if you want the ratio of what it can cache.',
}
