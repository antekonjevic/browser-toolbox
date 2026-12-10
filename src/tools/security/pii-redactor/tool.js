// Personal details and secrets in a text replaced, before the text is shared.
import { GROUPS, redactText } from '#lib/text/redact.js'

export const inputLabel = 'Text'
export const outputLabel = 'Redacted text'

export const options = [
  { id: 'contact', type: 'switch', label: 'Email addresses and phone numbers', default: true },
  {
    id: 'numbers',
    type: 'switch',
    label: 'Card numbers, IBANs and US social security numbers',
    default: true,
  },
  { id: 'network', type: 'switch', label: 'IP and MAC addresses', default: true },
  { id: 'secrets', type: 'switch', label: 'Keys, tokens and passwords', default: true },
  {
    id: 'style',
    type: 'select',
    label: 'Replace with',
    data: [
      { value: 'numbered', label: 'A numbered label: [EMAIL_1]' },
      { value: 'label', label: 'A label: [EMAIL]' },
      { value: 'blocks', label: 'Black blocks' },
    ],
    default: 'numbered',
  },
]

export function run(input, { style, ...on }) {
  return redactText(input, { groups: GROUPS.filter((group) => on[group]), style })
}

export const examples = [
  {
    input:
      'Hi, this is Ana (ana.kovac@example.com, +385 91 555 0132).\nThe login from 203.0.113.42 failed again, and so did ana.kovac@example.com on the VPN.\nDATABASE_URL=postgres://shop:s3cr3t@db.internal:5432/shop\nRefund to HR12 1001 0051 8630 0016 0, card 4111 1111 1111 1111.',
    output:
      'Hi, this is Ana ([EMAIL_1], [PHONE_1]).\nThe login from [IP_ADDRESS_1] failed again, and so did [EMAIL_1] on the VPN.\nDATABASE_URL=postgres://[CREDENTIALS_1]@db.internal:5432/shop\nRefund to [IBAN_1], card [CARD_NUMBER_1].',
  },
  {
    input: 'Authorization: Bearer abc.def-ghi_jkl123\napi_key = "k-12345"\nmax_tokens=1024',
    options: { style: 'label' },
    output: 'Authorization: Bearer [TOKEN]\napi_key = "[SECRET]"\nmax_tokens=1024',
  },
  {
    input: 'ann@x.io wrote to bob@x.io from 10.0.0.7 (aa:bb:cc:dd:ee:ff).',
    options: { style: 'blocks', network: false },
    output: '████████ wrote to ████████ from 10.0.0.7 (aa:bb:cc:dd:ee:ff).',
  },
  {
    input: 'ann@x.io, 10.0.0.7, 078-05-1120, password=abc',
    options: { contact: false, numbers: false, network: false, secrets: false },
    output: 'ann@x.io, 10.0.0.7, 078-05-1120, password=abc',
  },
  {
    input: 'Nothing to hide in this line: 42 apples.',
    output: 'Nothing to hide in this line: 42 apples.',
  },
]
