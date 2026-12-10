export default {
  slug: 'credit-card-validator',
  title: 'Credit card validator (Luhn)',
  description:
    'Check a card number with the Luhn algorithm, see which network its first digits belong to and whether its length fits that network.',
  kind: 'transform',
  keywords: [
    'luhn check',
    'luhn algorithm',
    'card number checker',
    'validate credit card number',
    'card network by number',
    'bin check',
    'mod 10',
  ],
  related: ['iban-validator', 'vat-number-validator', 'pii-redactor'],
  notice:
    'Checks that a number is well formed, not that the card exists or has money on it: only the bank knows that. The number stays in your browser, as everything here does. Network number ranges were checked on Dec 10, 2026; networks add ranges from time to time.',
}
