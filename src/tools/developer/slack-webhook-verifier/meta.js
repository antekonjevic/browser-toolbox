export default {
  slug: 'slack-webhook-verifier',
  title: 'Slack request signature verifier',
  description:
    'Check an X-Slack-Signature header against the request body, its timestamp and your signing secret, and see the expected value.',
  kind: 'custom',
  keywords: [
    'x-slack-signature',
    'slack signing secret',
    'verify slack request',
    'slack hmac',
    'slack webhook signature',
    'x-slack-request-timestamp',
  ],
  related: [
    'stripe-webhook-verifier',
    'github-webhook-verifier',
    'hmac-generator',
    'timestamp-to-date',
  ],
}
