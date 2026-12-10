export default {
  slug: 'security-headers-generator',
  title: 'Security headers generator',
  description:
    'Build the HTTP security headers for a site (HSTS, nosniff, frame, referrer and permissions policies) as Nginx, Apache, Caddy or plain headers.',
  kind: 'custom',
  keywords: [
    'hsts',
    'strict-transport-security',
    'x-frame-options',
    'x-content-type-options',
    'referrer-policy',
    'permissions-policy',
    'coop',
    'corp',
    'coep',
    'nginx',
    'apache',
    'helmet',
  ],
  related: [
    'csp-generator',
    'cors-header-generator',
    'cache-control-generator',
    'htaccess-redirect-generator',
  ],
}
