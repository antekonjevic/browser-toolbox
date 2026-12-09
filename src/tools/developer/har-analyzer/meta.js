export default {
  slug: 'har-analyzer',
  title: 'HAR analyzer',
  description:
    "Open a HAR file from your browser's network tab to see the slowest and largest requests, failures, and totals by type and by domain.",
  kind: 'custom',
  keywords: [
    'har viewer',
    'har file analyzer',
    'http archive',
    'network log',
    'slow requests',
    'har reader',
    'waterfall',
    'page load analysis',
  ],
  related: ['http-status-codes', 'curl-to-fetch', 'url-parser', 'json-formatter'],
  notice:
    'A HAR file holds cookies and login tokens. This page reads it in your browser only, but clean it before you send it to anyone.',
}
