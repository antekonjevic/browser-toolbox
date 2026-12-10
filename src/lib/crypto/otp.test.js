import { describe, expect, it } from 'vitest'
import { encodeBase32 } from '#lib/binary/basen.js'
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'
import {
  OTP_DIGITS_FIELD,
  OTP_HASH_FIELD,
  OTP_MOST_COUNTER,
  OTP_SECRET_FIELD,
  hotp,
  otpSettingsText,
  otpSetup,
  readOtpUri,
  readSecret,
  timeStep,
} from './otp.js'

const SECRET = utf8('12345678901234567890')

describe('readSecret', () => {
  it('reads Base32 the way authenticator apps show it', () => {
    const base32 = encodeBase32(SECRET)
    expect(base32).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
    expect(readSecret(base32)).toEqual(SECRET)
    expect(readSecret('gezd gnbv gy3t qojq gezd gnbv gy3t qojq')).toEqual(SECRET)
    expect(readSecret('GEZD-GNBV-GY3T-QOJQ-GEZD-GNBV-GY3T-QOJQ\n')).toEqual(SECRET)
    expect(readSecret('JBSWY3DPEHPK3PXP====')).toHaveLength(10)
  })

  it.each([
    ['', 'Enter the secret key.'],
    [' - ', 'Enter the secret key.'],
    ['not base32!', 'not valid Base32'],
    ['GEZDGNBV1', 'not valid Base32'],
    ['A', 'not valid Base32'],
    ['====', 'holds no whole byte'],
  ])('refuses "%s"', (text, message) => {
    expect(() => readSecret(text)).toThrow(ToolError)
    expect(() => readSecret(text)).toThrow(message)
  })
})

describe('hotp', () => {
  // RFC 4226, appendix D.
  it('gives the test values of the RFC', async () => {
    const expected = [
      '755224',
      '287082',
      '359152',
      '969429',
      '338314',
      '254676',
      '287922',
      '162583',
      '399871',
      '520489',
    ]
    for (const [counter, code] of expected.entries()) {
      expect(await hotp(SECRET, counter)).toBe(code)
    }
  })

  // RFC 6238, appendix B: the secret is as long as the hash.
  it.each([
    [59, '94287082', '46119246', '90693936'],
    [1111111109, '07081804', '68084774', '25091201'],
    [1111111111, '14050471', '67062674', '99943326'],
    [1234567890, '89005924', '91819424', '93441116'],
    [2000000000, '69279037', '90698825', '38618901'],
    [20000000000, '65353130', '77737706', '47863826'],
  ])('gives the timed test values at %d seconds', async (seconds, sha1, sha256, sha512) => {
    const { counter } = timeStep(seconds * 1000)
    const secret = (size) => utf8('1234567890'.repeat(7).slice(0, size))
    expect(await hotp(secret(20), counter, { digits: 8, hash: 'SHA1' })).toBe(sha1)
    expect(await hotp(secret(32), counter, { digits: 8, hash: 'SHA256' })).toBe(sha256)
    expect(await hotp(secret(64), counter, { digits: 8, hash: 'SHA512' })).toBe(sha512)
  })

  it('keeps the zeros in front, at every length', async () => {
    // Counter 19 gives a code that starts with 0 for this secret.
    const codes = await Promise.all(
      Array.from({ length: 200 }, (_, counter) => hotp(SECRET, counter, { digits: 7 })),
    )
    expect(codes.every((code) => /^\d{7}$/.test(code))).toBe(true)
    expect(codes.some((code) => code.startsWith('0'))).toBe(true)
  })

  it('takes the largest counter, and refuses what is no counter', async () => {
    expect(await hotp(SECRET, OTP_MOST_COUNTER)).toMatch(/^\d{6}$/)
    for (const counter of [-1, 1.5, NaN, 2 ** 53]) {
      await expect(hotp(SECRET, counter)).rejects.toThrow('The counter must be a whole number')
    }
  })
})

describe('timeStep', () => {
  it('says which period it is, and how long it lasts', () => {
    expect(timeStep(0)).toEqual({ counter: 0, left: 30 })
    expect(timeStep(29_999)).toEqual({ counter: 0, left: 1 })
    expect(timeStep(30_000)).toEqual({ counter: 1, left: 30 })
    expect(timeStep(59_000)).toEqual({ counter: 1, left: 1 })
    expect(timeStep(125_500, 60)).toEqual({ counter: 2, left: 55 })
  })
})

describe('readOtpUri', () => {
  it('reads a link with everything in it', () => {
    expect(
      readOtpUri(
        ' otpauth://totp/ACME%20Co:john.doe@example.com?secret=HXDMVJECJJWSRB3HWIZR4IFUGFTMXBOZ&issuer=ACME%20Co&algorithm=SHA1&digits=6&period=30 ',
      ),
    ).toEqual({
      type: 'totp',
      secret: 'HXDMVJECJJWSRB3HWIZR4IFUGFTMXBOZ',
      label: 'ACME Co:john.doe@example.com',
      issuer: 'ACME Co',
      hash: 'SHA1',
      digits: 6,
      period: 30,
    })
  })

  it('reads a counted link, and leaves out what the link does not say', () => {
    expect(readOtpUri('otpauth://hotp/Label?secret=JBSWY3DPEHPK3PXP&counter=7')).toEqual({
      type: 'hotp',
      secret: 'JBSWY3DPEHPK3PXP',
      label: 'Label',
      counter: 7,
    })
    expect(readOtpUri('OTPAUTH://TOTP/?secret=JBSWY3DPEHPK3PXP&algorithm=sha-256')).toEqual({
      type: 'totp',
      secret: 'JBSWY3DPEHPK3PXP',
      label: '',
      hash: 'SHA256',
    })
    expect(readOtpUri('otpauth://totp/100%?secret=JBSWY3DPEHPK3PXP').label).toBe('100%')
  })

  it.each([
    ['JBSWY3DPEHPK3PXP', 'not an otpauth:// link'],
    ['https://example.com/totp?secret=JBSWY3DPEHPK3PXP', 'must start with otpauth://totp/'],
    ['otpauth://steam/x?secret=JBSWY3DPEHPK3PXP', 'must start with otpauth://totp/'],
    ['otpauth://totp/x?issuer=A', 'no secret'],
    ['otpauth://totp/x?secret=', 'no secret'],
    ['otpauth://totp/x?secret=A&algorithm=MD5', 'asks for MD5'],
    ['otpauth://totp/x?secret=A&digits=9', 'digits of “9”'],
    ['otpauth://totp/x?secret=A&digits=six', 'digits of “six”'],
    ['otpauth://totp/x?secret=A&period=0', 'period of “0”'],
    ['otpauth://hotp/x?secret=A&counter=-1', 'counter of “-1”'],
    ['otpauth://hotp/x?secret=A&counter=1.5', 'counter of “1.5”'],
  ])('refuses %s', (link, message) => {
    expect(() => readOtpUri(link)).toThrow(ToolError)
    expect(() => readOtpUri(link)).toThrow(message)
  })
})

describe('otpSetup', () => {
  const form = { digits: 6, hash: 'SHA1', period: 30 }

  it('takes the settings of the form with a plain secret', () => {
    const setup = otpSetup('JBSWY3DPEHPK3PXP', form, 'totp')
    expect(setup).toEqual({ ...form, secret: readSecret('JBSWY3DPEHPK3PXP'), label: '' })
    expect(otpSettingsText(setup, 'a new code every 30 seconds')).toBe(
      '6 digits, SHA-1, a new code every 30 seconds',
    )
  })

  it('lets a link overrule the form in what it states', () => {
    const link =
      ' otpauth://totp/ACME:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=ACME&algorithm=SHA256&digits=8&period=60'
    const setup = otpSetup(link, form, 'totp')
    expect(setup).toEqual({
      digits: 8,
      hash: 'SHA256',
      period: 60,
      secret: readSecret('JBSWY3DPEHPK3PXP'),
      label: 'ACME:alice@example.com',
    })
    expect(otpSettingsText(setup, 'a new code every 60 seconds')).toBe(
      '8 digits, SHA-256, a new code every 60 seconds (from the link for ACME:alice@example.com)',
    )
    expect(otpSettingsText(setup)).toBe(
      '8 digits, SHA-256 (from the link for ACME:alice@example.com)',
    )
    // What the link leaves out stays as the form has it.
    expect(otpSetup('otpauth://totp/?secret=JBSWY3DPEHPK3PXP', form, 'totp')).toMatchObject({
      ...form,
      label: '',
    })
  })

  it('puts the issuer in front of a label that does not name it', () => {
    const link = 'otpauth://hotp/alice?secret=JBSWY3DPEHPK3PXP&issuer=ACME&counter=4'
    expect(otpSetup(link, { digits: 6, hash: 'SHA1', counter: 0 }, 'hotp')).toMatchObject({
      counter: 4,
      label: 'ACME:alice',
    })
  })

  it('refuses a link of the other kind, and a secret that is none', () => {
    expect(() => otpSetup('otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP', form, 'totp')).toThrow(
      'This link is for counter-based codes (HOTP): use the HOTP generator for it.',
    )
    expect(() => otpSetup('otpauth://totp/x?secret=JBSWY3DPEHPK3PXP', form, 'hotp')).toThrow(
      'This link is for time-based codes (TOTP): use the TOTP generator for it.',
    )
    expect(() => otpSetup('otpauth://totp/x?secret=1', form, 'totp')).toThrow('not valid Base32')
    expect(() => otpSetup('hello world!', form, 'totp')).toThrow('not valid Base32')
  })

  it('offers the fields both generators have', () => {
    expect(OTP_SECRET_FIELD.required).toBe(true)
    expect(OTP_DIGITS_FIELD.data.map((item) => item.value)).toEqual(['6', '7', '8'])
    expect(OTP_HASH_FIELD.data.map((item) => item.label)).toEqual(['SHA-1', 'SHA-256', 'SHA-512'])
  })
})
