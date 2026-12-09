// Checking the signatures that Stripe, GitHub and Slack put on the requests
// they send: an HMAC of the request body under a secret both sides know.
import { utf8 } from '#lib/binary/bytes.js'
import { relativeTime } from '#lib/time/relative.js'
import { ToolError } from '#toolkit/tool-error.js'
import { hmac, toHex } from './hash.js'

// Signatures older or newer than this are refused as replays, by Stripe's
// libraries and by Slack's instructions alike.
const TOLERANCE = 300

// Pasting a request body into a form can change its line breaks. When the
// signature fails, these readings of the body are tried too.
const READINGS = [
  ['without the line break at its end', (body) => body.replace(/\r?\n$/, '')],
  ['with a line break at its end', (body) => `${body}\n`],
  ['with Windows line breaks (CRLF)', (body) => body.replace(/\r?\n/g, '\r\n')],
]

const sign = async (algorithm, secret, text) =>
  toHex(await hmac(algorithm, utf8(secret.trim()), utf8(text)))

/**
 * Whether one of the `received` signatures (hex) is the HMAC of what the
 * sender signed: `signedText(body)`. Gives `{ valid, reading, expected }`:
 * `expected` is the signature of the body as pasted, and `reading` says how
 * the body had to be read for a match, when not as pasted.
 */
export async function checkSignature({
  algorithm = 'SHA-256',
  secret,
  body,
  signedText = (text) => text,
  received,
}) {
  const wanted = received.map((signature) => signature.toLowerCase())
  const expected = await sign(algorithm, secret, signedText(body))
  if (wanted.includes(expected)) return { valid: true, reading: null, expected }
  for (const [reading, read] of READINGS) {
    const other = read(body)
    if (other !== body && wanted.includes(await sign(algorithm, secret, signedText(other)))) {
      return { valid: true, reading, expected }
    }
  }
  return { valid: false, reading: null, expected }
}

/** 2017-04-21 11:36:17 UTC, from a Unix time in seconds. */
export const formatSignedAt = (seconds) =>
  `${new Date(seconds * 1000)
    .toISOString()
    .replace('T', ' ')
    .replace(/\.\d+Z$/, '')} UTC`

/**
 * The verdict in a sentence, and the details below it. `age` is
 * `{ timestamp, now }` (seconds, Date) when the age of the signature counts;
 * `hints` are the usual reasons for a mismatch at this sender.
 */
export function signatureReport(
  { valid, reading, expected },
  { received, prefix = '', age, hints },
) {
  const lines = [
    `Expected signature: ${prefix}${expected}`,
    ...received.map((signature) => `Received signature: ${prefix}${signature.toLowerCase()}`),
  ]
  let verdict = 'Valid: the signature matches this payload and secret.'
  if (!valid) {
    verdict = 'Not valid: the signature does not match this payload and secret.'
    lines.push('', 'Things to check:', ...hints.map((hint) => `- ${hint}`))
  } else if (age && Math.abs(age.now.getTime() / 1000 - age.timestamp) > TOLERANCE) {
    verdict = `The signature matches, but the request is dated ${relativeTime(age.timestamp, age.now.getTime())}: more than 5 minutes away, so the request would be refused as a replay.`
  } else if (reading) {
    verdict = `Valid when the payload is read ${reading}: the signature is right, and pasting changed the line breaks.`
  }
  return { verdict, text: lines.join('\n') }
}

const isHex = (text, length) => new RegExp(`^[0-9a-f]{${length}}$`, 'i').test(text)

/** A Stripe-Signature header: t=1492774577,v1=5257a8…,v0=… */
export function readStripeHeader(text) {
  const items = text
    .trim()
    .replace(/^stripe-signature\s*:\s*/i, '')
    .split(',')
    .map((item) => item.trim().split('='))
  const timestamp = items.find(([name]) => name === 't')?.[1] ?? ''
  const signatures = items.filter(([name]) => name === 'v1').map(([, value]) => value ?? '')
  if (!/^\d{1,12}$/.test(timestamp)) {
    throw new ToolError(
      'The header has no timestamp. A Stripe-Signature header looks like t=1492774577,v1=5257a869… (64 hex digits).',
    )
  }
  if (signatures.length === 0 || !signatures.every((signature) => isHex(signature, 64))) {
    throw new ToolError(
      'The header has no v1 signature of 64 hex digits. A Stripe-Signature header looks like t=1492774577,v1=5257a869….',
    )
  }
  return { timestamp: Number(timestamp), signatures }
}

/** An X-Hub-Signature-256 (or older X-Hub-Signature) header: sha256=… or sha1=… */
export function readGithubSignature(text) {
  const match = /^(?:x-hub-signature(?:-256)?\s*:\s*)?(sha256|sha1)=([0-9a-f]+)$/i.exec(text.trim())
  const sha256 = match?.[1].toLowerCase() === 'sha256'
  if (!match || match[2].length !== (sha256 ? 64 : 40)) {
    throw new ToolError(
      'This is not a GitHub signature. X-Hub-Signature-256 is sha256= followed by 64 hex digits; the older X-Hub-Signature is sha1= followed by 40.',
    )
  }
  return { algorithm: sha256 ? 'SHA-256' : 'SHA-1', signature: match[2] }
}

/** An X-Slack-Signature header: v0=… */
export function readSlackSignature(text) {
  const match = /^(?:x-slack-signature\s*:\s*)?v0=([0-9a-f]{64})$/i.exec(text.trim())
  if (!match) {
    throw new ToolError(
      'This is not a Slack signature. X-Slack-Signature is v0= followed by 64 hex digits.',
    )
  }
  return match[1]
}

/** An X-Slack-Request-Timestamp header: a Unix time in seconds. */
export function readSlackTimestamp(text) {
  const match = /^(?:x-slack-request-timestamp\s*:\s*)?(\d{1,12})$/i.exec(text.trim())
  if (!match) {
    throw new ToolError(
      'The timestamp is the value of the X-Slack-Request-Timestamp header: a number of seconds, such as 1531420618.',
    )
  }
  return match[1]
}
