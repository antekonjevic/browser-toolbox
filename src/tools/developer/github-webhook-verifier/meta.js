export default {
  slug: 'github-webhook-verifier',
  title: 'GitHub webhook signature verifier',
  description:
    'Check an X-Hub-Signature-256 header against the raw payload and your webhook secret, and see the expected signature when it fails.',
  kind: 'custom',
  keywords: [
    'x-hub-signature-256',
    'github webhook secret',
    'verify github webhook',
    'sha256 signature',
    'github hmac',
    'webhook signature mismatch',
  ],
  related: ['stripe-webhook-verifier', 'slack-webhook-verifier', 'hmac-generator'],
}
