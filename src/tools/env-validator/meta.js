export default {
  slug: 'env-validator',
  title: '.env validator',
  description:
    'Check a .env file for lines without =, bad names and unclosed quotes, and warn about repeated keys, spaces around = and unquoted #.',
  category: 'formatting',
  kind: 'transform',
  keywords: [
    'dotenv checker',
    'env file lint',
    'validate dotenv',
    'environment variables',
    '.env syntax',
  ],
  related: ['env-diff', 'json-validator', 'csv-validator'],
}
