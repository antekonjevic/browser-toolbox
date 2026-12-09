export default {
  slug: 'email-normalizer',
  title: 'Email address normalizer',
  description:
    'Reduce email addresses to the mailbox they reach: lowercase, Gmail dots removed and plus tags stripped. Finds duplicate sign-ups.',
  kind: 'transform',
  keywords: [
    'normalize email',
    'remove plus alias',
    'gmail dots',
    'canonical email address',
    'email deduplication',
    'strip plus tag',
    'googlemail',
  ],
  related: ['email-extractor', 'remove-duplicate-lines', 'sort-lines'],
}
