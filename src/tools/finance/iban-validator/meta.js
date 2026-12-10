export default {
  slug: 'iban-validator',
  title: 'IBAN validator',
  description:
    'Check an IBAN: the country, the length and format that country uses, and the check digits, with the right check digits when they are wrong.',
  kind: 'transform',
  keywords: [
    'check iban',
    'iban checker',
    'verify iban',
    'iban check digits',
    'international bank account number',
    'bban',
    'iban format',
  ],
  related: ['credit-card-validator', 'vat-number-validator', 'pii-redactor'],
  notice:
    'Checks that an IBAN is well formed, not that the account exists: only the bank knows that. Country formats are those of release 101 of the IBAN registry kept by SWIFT. The check digits some countries add inside the account part are not checked.',
}
