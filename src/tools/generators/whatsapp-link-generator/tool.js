// WhatsApp "click to chat" links: https://wa.me/<number>?text=<message>.
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Link'

export const fields = [
  {
    id: 'phone',
    type: 'text',
    label: 'Phone number, with country code',
    default: '',
    placeholder: '+1 555 010 0199',
    required: true,
    wide: true,
  },
  { id: 'message', type: 'textarea', label: 'Message to start with (optional)', default: '' },
]

/** The number in the form WhatsApp wants: digits only, starting with the country code. */
export function internationalDigits(phone) {
  const digits = phone.replace(/[\s().-]/g, '').replace(/^(\+|00)/, '')
  if (!/^\d+$/.test(digits)) {
    throw new ToolError('A phone number has only digits, spaces, brackets, dashes and a leading +.')
  }
  if (digits.startsWith('0')) {
    throw new ToolError(
      'Start with the country code and drop the leading 0: a UK number 07700 900123 becomes +44 7700 900123.',
    )
  }
  if (digits.length < 7 || digits.length > 15) {
    throw new ToolError(`A full phone number has 7 to 15 digits; this one has ${digits.length}.`)
  }
  return digits
}

export function build({ phone, message }) {
  const text = message.trim()
  return `https://wa.me/${internationalDigits(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export const examples = [
  {
    values: { phone: '+1 (555) 010-0199', message: 'Hello! I have a question about my order.' },
    output: 'https://wa.me/15550100199?text=Hello!%20I%20have%20a%20question%20about%20my%20order.',
  },
  { values: { phone: '0044 7700 900123' }, output: 'https://wa.me/447700900123' },
  {
    values: { phone: '4915112345678', message: 'Grüße & danke\nBis bald' },
    output: 'https://wa.me/4915112345678?text=Gr%C3%BC%C3%9Fe%20%26%20danke%0ABis%20bald',
  },
]

export const invalid = [
  { values: { phone: '555-CALL-NOW' } },
  { values: { phone: '07700 900123' } },
  { values: { phone: '12345' } },
  { values: { phone: '1234567890123456' } },
]
