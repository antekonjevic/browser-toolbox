export default {
  slug: 'basic-auth-generator',
  title: 'Basic Auth header generator',
  description:
    'Turn a username and password into an HTTP Basic Authorization header, a curl command or the bare Base64 value.',
  kind: 'custom',
  keywords: [
    'basic authentication',
    'authorization header',
    'http basic auth',
    'base64 credentials',
    'curl basic auth',
  ],
  related: ['base64-encode', 'jwt-generator', 'hmac-generator'],
  notice:
    'Base64 is not encryption: anyone who sees the header can read the password. Send it only over HTTPS.',
}
