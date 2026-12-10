export default {
  slug: 'vat-number-validator',
  title: 'VAT number validator',
  description:
    'Check the VAT numbers of the 27 countries of the European Union and of the United Kingdom: the format each country uses and its check digits.',
  kind: 'transform',
  keywords: [
    'vat number checker',
    'check vat number',
    'vat id validator',
    'eu vat number format',
    'ust-idnr prüfen',
    'tva intracommunautaire',
    'vat check digit',
  ],
  related: ['iban-validator', 'credit-card-validator', 'pii-redactor'],
  notice:
    'Checks that a number is well formed, not that it is registered: for that, ask VIES, the lookup of the European Commission, or the tax office of the country. Northern Ireland numbers start with XI and Greek ones with EL. Countries change their rules from time to time; these were checked on Dec 10, 2026.',
}
