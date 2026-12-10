import {
  OTP_DIGITS_FIELD,
  OTP_HASH_FIELD,
  OTP_MOST_COUNTER,
  OTP_SECRET_FIELD,
  hotp,
  otpSettingsText,
  otpSetup,
} from '#lib/crypto/otp.js'

export const fields = [
  OTP_SECRET_FIELD,
  {
    id: 'counter',
    type: 'number',
    label: 'Counter',
    description: 'How many codes were used before this one',
    default: 0,
    min: 0,
    max: OTP_MOST_COUNTER,
    integer: true,
  },
  {
    id: 'count',
    type: 'number',
    label: 'Codes to list',
    default: 5,
    min: 1,
    max: 50,
    integer: true,
  },
  OTP_DIGITS_FIELD,
  OTP_HASH_FIELD,
]

export const outputs = [
  { id: 'code', label: 'Code' },
  { id: 'counter', label: 'For counter' },
  { id: 'settings', label: 'Made with', wide: true },
]
export const outputLabel = 'This code and the next ones (counter: code)'

export async function build({ secret, counter, count, digits, hash }) {
  const setup = otpSetup(secret, { counter, digits: Number(digits), hash }, 'hotp')
  const codes = await Promise.all(
    Array.from({ length: count }, (_, index) => hotp(setup.secret, setup.counter + index, setup)),
  )
  return {
    code: codes[0],
    counter: setup.counter,
    settings: otpSettingsText(setup),
    text: codes.map((code, index) => `${setup.counter + index}: ${code}`).join('\n'),
  }
}

// The secret of the test values in RFC 4226, appendix D: the text 12345678901234567890.
const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

export const examples = [
  {
    values: { secret: RFC_SECRET, counter: 0, count: 10 },
    output: {
      code: '755224',
      counter: 0,
      settings: '6 digits, SHA-1',
      text: '0: 755224\n1: 287082\n2: 359152\n3: 969429\n4: 338314\n5: 254676\n6: 287922\n7: 162583\n8: 399871\n9: 520489',
    },
  },
  {
    values: { secret: 'gezd gnbv gy3t qojq gezd gnbv gy3t qojq', counter: 7, count: 1 },
    output: { code: '162583', counter: 7, settings: '6 digits, SHA-1', text: '7: 162583' },
  },
  {
    values: { secret: RFC_SECRET, counter: 1, digits: '8', hash: 'SHA256' },
    output: {
      code: '32247374',
      counter: 1,
      settings: '8 digits, SHA-256',
      text: '1: 32247374\n2: 66254785\n3: 67496144\n4: 25480556\n5: 89697997',
    },
  },
  {
    values: { secret: RFC_SECRET, counter: 1, digits: '7', hash: 'SHA512', count: 2 },
    output: {
      code: '9342147',
      counter: 1,
      settings: '7 digits, SHA-512',
      text: '1: 9342147\n2: 1730102',
    },
  },
  {
    values: {
      secret: `otpauth://hotp/Example:alice@example.com?secret=${RFC_SECRET}&issuer=Example&counter=3&digits=8`,
      counter: 100,
      count: 2,
    },
    output: {
      code: '26969429',
      counter: 3,
      settings: '8 digits, SHA-1 (from the link for Example:alice@example.com)',
      text: '3: 26969429\n4: 40338314',
    },
  },
  {
    values: { secret: 'JBSWY3DPEHPK3PXP', counter: 9007199254740991, count: 1 },
    output: {
      code: '696440',
      counter: 9007199254740991,
      settings: '6 digits, SHA-1',
      text: '9007199254740991: 696440',
    },
  },
]

export const invalid = [
  { values: { secret: 'not base32!' } },
  { values: { secret: 'A' } },
  { values: { secret: `otpauth://totp/x?secret=${RFC_SECRET}` } },
  { values: { secret: 'otpauth://hotp/x?issuer=Example' } },
  // The list would run past the largest counter.
  { values: { secret: RFC_SECRET, counter: 9007199254740991, count: 2 } },
]
