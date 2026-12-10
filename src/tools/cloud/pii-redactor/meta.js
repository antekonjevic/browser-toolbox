export default {
  slug: 'pii-redactor',
  title: 'PII and secret redactor',
  description:
    'Replace email addresses, phone numbers, card numbers, IBANs, IP addresses, keys, tokens and passwords in a text before you share it.',
  kind: 'transform',
  keywords: [
    'redact text',
    'remove personal data',
    'anonymize text',
    'pii remover',
    'mask email',
    'hide api keys',
    'scrub logs',
    'redact secrets',
    'data masking',
    'sanitize logs',
  ],
  related: [
    'email-extractor',
    'phone-number-extractor',
    'string-obfuscator',
    'prompt-diff',
    'rag-chunking-visualizer',
  ],
  notice:
    'Finds only what has a recognisable shape. Names, street addresses, dates of birth and anything written in an unusual way stay in the text. A phone number is found when it has a + or a 0 in front, brackets or dashes in it, or a word such as phone or tel before it. Read the result before you share it.',
}
