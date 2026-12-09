export default {
  slug: 'stripe-webhook-verifier',
  title: 'Stripe webhook signature verifier',
  description:
    'Check a Stripe-Signature header against the raw payload and your endpoint secret, and see the expected signature when it fails.',
  kind: 'custom',
  keywords: [
    'stripe signature',
    'stripe-signature header',
    'whsec',
    'verify stripe webhook',
    'webhook signature mismatch',
    'stripe hmac',
    'construct event',
  ],
  related: [
    'github-webhook-verifier',
    'slack-webhook-verifier',
    'hmac-generator',
    'timestamp-to-date',
  ],
}
