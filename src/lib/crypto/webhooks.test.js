import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  checkSignature,
  formatSignedAt,
  readGithubSignature,
  readSlackSignature,
  readSlackTimestamp,
  readStripeHeader,
  signatureReport,
} from './webhooks.js'

const hmac = (algorithm, secret, text) => createHmac(algorithm, secret).update(text).digest('hex')

describe('checkSignature', () => {
  // The example in GitHub's documentation on validating webhook deliveries.
  const github = {
    secret: "It's a Secret to Everybody",
    body: 'Hello, World!',
    received: ['757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17'],
  }

  it('accepts the signature of the body as pasted', async () => {
    expect(await checkSignature(github)).toEqual({
      valid: true,
      reading: null,
      expected: github.received[0],
    })
  })

  it('compares without regard to case, and against every signature given', async () => {
    const received = ['0'.repeat(64), github.received[0].toUpperCase()]
    expect((await checkSignature({ ...github, received })).valid).toBe(true)
  })

  it('ignores white space around the secret', async () => {
    expect((await checkSignature({ ...github, secret: `  ${github.secret}\n` })).valid).toBe(true)
  })

  it('refuses another body or another secret, and says what it expected', async () => {
    const result = await checkSignature({ ...github, body: 'Hello, World?' })
    expect(result).toEqual({
      valid: false,
      reading: null,
      expected: hmac('sha256', github.secret, 'Hello, World?'),
    })
    expect((await checkSignature({ ...github, secret: 'other' })).valid).toBe(false)
  })

  it('signs with another hash when asked', async () => {
    const received = [hmac('sha1', 'secret', 'body')]
    expect(
      (await checkSignature({ algorithm: 'SHA-1', secret: 'secret', body: 'body', received }))
        .valid,
    ).toBe(true)
  })

  it('signs what the sender signs, not just the body', async () => {
    // The example in Slack's documentation on verifying requests.
    const body =
      'token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c'
    const result = await checkSignature({
      secret: '8f742231b10e8888abcd99yyyzzz85a5',
      body,
      signedText: (text) => `v0:1531420618:${text}`,
      received: ['a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503'],
    })
    expect(result.valid).toBe(true)
  })

  it.each([
    ['{"a":1}\n', '{"a":1}', 'without the line break at its end'],
    ['{"a":1}\r\n', '{"a":1}', 'without the line break at its end'],
    ['{"a":1}', '{"a":1}\n', 'with a line break at its end'],
    ['{\n"a":1\n}', '{\r\n"a":1\r\n}', 'with Windows line breaks (CRLF)'],
  ])('tries other readings of the line breaks: %j', async (pasted, sent, reading) => {
    const received = [hmac('sha256', 'secret', sent)]
    expect(await checkSignature({ secret: 'secret', body: pasted, received })).toEqual({
      valid: true,
      reading,
      expected: hmac('sha256', 'secret', pasted),
    })
  })

  it('does not count a reading that changes nothing', async () => {
    // A body with CRLF already: that reading is the body as pasted, which did not match.
    const result = await checkSignature({ secret: 'secret', body: 'a\r\nb', received: ['00'] })
    expect(result.valid).toBe(false)
  })
})

describe('formatSignedAt', () => {
  it('writes the moment in UTC', () => {
    expect(formatSignedAt(1492774577)).toBe('2017-04-21 11:36:17 UTC')
    expect(formatSignedAt(0)).toBe('1970-01-01 00:00:00 UTC')
  })
})

describe('signatureReport', () => {
  const expected = 'ab'.repeat(32)
  const options = { received: ['AB'.repeat(32)], hints: ['Use the raw body.', 'Check the secret.'] }
  const now = new Date(1492774577000)

  it('says valid and lists the signatures', () => {
    expect(
      signatureReport({ valid: true, reading: null, expected }, { ...options, prefix: 'sha256=' }),
    ).toEqual({
      verdict: 'Valid: the signature matches this payload and secret.',
      text: `Expected signature: sha256=${expected}\nReceived signature: sha256=${expected}`,
    })
  })

  it('says not valid and what to check', () => {
    const received = ['11'.repeat(32), '22'.repeat(32)]
    expect(
      signatureReport({ valid: false, reading: null, expected }, { ...options, received }),
    ).toEqual({
      verdict: 'Not valid: the signature does not match this payload and secret.',
      text: [
        `Expected signature: ${expected}`,
        `Received signature: ${received[0]}`,
        `Received signature: ${received[1]}`,
        '',
        'Things to check:',
        '- Use the raw body.',
        '- Check the secret.',
      ].join('\n'),
    })
  })

  it('says how the payload had to be read', () => {
    const { verdict } = signatureReport(
      { valid: true, reading: 'with a line break at its end', expected },
      options,
    )
    expect(verdict).toBe(
      'Valid when the payload is read with a line break at its end: the signature is right, and pasting changed the line breaks.',
    )
  })

  it('counts the age of the signature only when asked', () => {
    const result = { valid: true, reading: null, expected }
    const old = { timestamp: 1492774577 - 301, now }
    expect(signatureReport(result, { ...options, age: old }).verdict).toMatch(
      /^The signature matches, but the request is dated 5 minutes ago: more than 5 minutes away, so the request would be refused as a replay\.$/,
    )
    const ahead = { timestamp: 1492774577 + 3600, now }
    expect(signatureReport(result, { ...options, age: ahead }).verdict).toMatch(
      /^The signature matches, but the request is dated in 1 hour: /,
    )
    const fresh = { timestamp: 1492774577 - 300, now }
    expect(signatureReport(result, { ...options, age: fresh }).verdict).toMatch(/^Valid: /)
    expect(signatureReport(result, { ...options, age: null }).verdict).toMatch(/^Valid: /)
    // A signature that does not match is not valid, however fresh.
    expect(
      signatureReport({ valid: false, reading: null, expected }, { ...options, age: old }).verdict,
    ).toMatch(/^Not valid: /)
  })
})

describe('readStripeHeader', () => {
  const v1 = '5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd'

  it('reads the timestamp and the v1 signatures', () => {
    expect(
      readStripeHeader(
        `t=1492774577,v1=${v1},v0=6ffbb59b2300aae63f272406069a9788598b792a944a07aba816edb039989a39`,
      ),
    ).toEqual({
      timestamp: 1492774577,
      signatures: [v1],
    })
    expect(
      readStripeHeader(`  Stripe-Signature: t=1492774577, v1=${v1}, v1=${'0'.repeat(64)} `),
    ).toEqual({
      timestamp: 1492774577,
      signatures: [v1, '0'.repeat(64)],
    })
  })

  it.each([
    ['', 'The header has no timestamp.'],
    [`v1=${v1}`, 'The header has no timestamp.'],
    [`t=soon,v1=${v1}`, 'The header has no timestamp.'],
    [`t,v1=${v1}`, 'The header has no timestamp.'],
    ['t=1492774577', 'The header has no v1 signature of 64 hex digits.'],
    ['t=1492774577,v1=abc', 'The header has no v1 signature of 64 hex digits.'],
    ['t=1492774577,v1', 'The header has no v1 signature of 64 hex digits.'],
    [`t=1492774577,v0=${v1}`, 'The header has no v1 signature of 64 hex digits.'],
  ])('refuses %j', (text, message) => {
    expect(() => readStripeHeader(text)).toThrow(ToolError)
    expect(() => readStripeHeader(text)).toThrow(message)
  })
})

describe('readGithubSignature', () => {
  it('reads both headers', () => {
    expect(readGithubSignature(` sha256=${'a'.repeat(64)} `)).toEqual({
      algorithm: 'SHA-256',
      signature: 'a'.repeat(64),
    })
    expect(readGithubSignature(`X-Hub-Signature-256: SHA256=${'A'.repeat(64)}`)).toEqual({
      algorithm: 'SHA-256',
      signature: 'A'.repeat(64),
    })
    expect(readGithubSignature(`x-hub-signature: sha1=${'b'.repeat(40)}`)).toEqual({
      algorithm: 'SHA-1',
      signature: 'b'.repeat(40),
    })
  })

  it('refuses anything else', () => {
    for (const text of [
      '',
      'a'.repeat(64),
      `sha256=${'a'.repeat(40)}`,
      `sha1=${'a'.repeat(64)}`,
      `sha512=${'a'.repeat(128)}`,
      'sha256=xyz',
    ])
      expect(() => readGithubSignature(text)).toThrow('This is not a GitHub signature.')
    expect(() => readGithubSignature('nope')).toThrow(ToolError)
  })
})

describe('readSlackSignature and readSlackTimestamp', () => {
  it('reads the signature', () => {
    expect(readSlackSignature(` v0=${'a'.repeat(64)} `)).toBe('a'.repeat(64))
    expect(readSlackSignature(`X-Slack-Signature: V0=${'A'.repeat(64)}`)).toBe('A'.repeat(64))
  })

  it('refuses another signature', () => {
    for (const text of ['', 'a'.repeat(64), `v1=${'a'.repeat(64)}`, `v0=${'a'.repeat(63)}`])
      expect(() => readSlackSignature(text)).toThrow('This is not a Slack signature.')
    expect(() => readSlackSignature('nope')).toThrow(ToolError)
  })

  it('reads the timestamp as text', () => {
    expect(readSlackTimestamp(' 1531420618 ')).toBe('1531420618')
    expect(readSlackTimestamp('X-Slack-Request-Timestamp: 1531420618')).toBe('1531420618')
  })

  it('refuses another timestamp', () => {
    for (const text of ['', 'now', '1531420618.5', '-5', '1'.repeat(13)])
      expect(() => readSlackTimestamp(text)).toThrow(
        'The timestamp is the value of the X-Slack-Request-Timestamp header',
      )
    expect(() => readSlackTimestamp('x')).toThrow(ToolError)
  })
})
