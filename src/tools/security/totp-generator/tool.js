import {
  OTP_DIGITS_FIELD,
  OTP_HASH_FIELD,
  OTP_SECRET_FIELD,
  hotp,
  otpSettingsText,
  otpSetup,
  timeStep,
} from '#lib/crypto/otp.js'

export const fields = [
  OTP_SECRET_FIELD,
  OTP_DIGITS_FIELD,
  {
    id: 'period',
    type: 'number',
    label: 'New code every',
    default: 30,
    min: 1,
    max: 86400,
    integer: true,
    suffix: ' seconds',
  },
  OTP_HASH_FIELD,
]

export const outputs = [
  { id: 'code', label: 'Code now' },
  { id: 'left', label: 'Changes in' },
  { id: 'next', label: 'Next code' },
  { id: 'settings', label: 'Made with', wide: true },
]

const seconds = (count) => `${count} second${count === 1 ? '' : 's'}`

/**
 * The code at the moment `now`, the one after it, and how long the first one
 * still counts: `left` in words, `share` as the part of the period that is left.
 */
export async function build({ secret, digits, period, hash }, random, now) {
  const setup = otpSetup(secret, { period, digits: Number(digits), hash }, 'totp')
  const { counter, left } = timeStep(now.getTime(), setup.period)
  return {
    code: await hotp(setup.secret, counter, setup),
    left: seconds(left),
    next: await hotp(setup.secret, counter + 1, setup),
    settings: otpSettingsText(setup, `a new code every ${seconds(setup.period)}`),
    share: left / setup.period,
  }
}

// The secrets and moments of the test values in RFC 6238, appendix B: the
// text 1234567890 over and over, as long as the hash.
const SHA1_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
const SHA256_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA'
const SHA512_SECRET =
  'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA'

export const examples = [
  {
    values: { secret: SHA1_SECRET, digits: '8' },
    now: '1970-01-01T00:00:59Z',
    output: {
      code: '94287082',
      left: '1 second',
      next: '37359152',
      settings: '8 digits, SHA-1, a new code every 30 seconds',
      share: 0.03333333333333333,
    },
  },
  {
    values: { secret: SHA1_SECRET },
    now: '2005-03-18T01:58:29Z',
    output: {
      code: '081804',
      left: '1 second',
      next: '050471',
      settings: '6 digits, SHA-1, a new code every 30 seconds',
      share: 0.03333333333333333,
    },
  },
  {
    values: { secret: SHA256_SECRET, digits: '8', hash: 'SHA256' },
    now: '2009-02-13T23:31:30Z',
    output: {
      code: '91819424',
      left: '30 seconds',
      next: '55512973',
      settings: '8 digits, SHA-256, a new code every 30 seconds',
      share: 1,
    },
  },
  {
    values: { secret: SHA512_SECRET, digits: '8', hash: 'SHA512' },
    now: '2033-05-18T03:33:20Z',
    output: {
      code: '38618901',
      left: '10 seconds',
      next: '41841313',
      settings: '8 digits, SHA-512, a new code every 30 seconds',
      share: 0.3333333333333333,
    },
  },
  {
    values: { secret: 'jbsw y3dp ehpk 3pxp', digits: '7', period: 60 },
    now: '2026-01-01T00:00:15Z',
    output: {
      code: '0254303',
      left: '45 seconds',
      next: '9277375',
      settings: '7 digits, SHA-1, a new code every 60 seconds',
      share: 0.75,
    },
  },
  {
    values: {
      secret:
        'otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&period=10&algorithm=SHA256',
    },
    now: '2026-01-01T00:00:09Z',
    output: {
      code: '775435',
      left: '1 second',
      next: '020526',
      settings:
        '6 digits, SHA-256, a new code every 10 seconds (from the link for Example:alice@example.com)',
      share: 0.1,
    },
  },
]

export const invalid = [
  { values: { secret: 'not base32!' } },
  { values: { secret: 'otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP&counter=1' } },
  { values: { secret: 'otpauth://totp/x?secret=JBSWY3DPEHPK3PXP&digits=10' } },
]
