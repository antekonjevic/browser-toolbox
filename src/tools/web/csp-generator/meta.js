export default {
  slug: 'csp-generator',
  title: 'Content Security Policy generator',
  description:
    'Build a Content-Security-Policy header one directive at a time. Keywords are quoted for you, sources are checked, and weak spots are pointed out.',
  kind: 'custom',
  keywords: [
    'csp',
    'content-security-policy',
    'script-src',
    'default-src',
    'frame-ancestors',
    'nonce',
    'unsafe-inline',
    'report-only',
    'xss',
    'meta tag',
    'nginx',
    'apache',
  ],
  related: [
    'security-headers-generator',
    'sri-hash-generator',
    'cors-header-generator',
    'cache-control-generator',
  ],
}
