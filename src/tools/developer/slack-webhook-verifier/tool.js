import {
  checkSignature,
  formatSignedAt,
  readSlackSignature,
  readSlackTimestamp,
  signatureReport,
} from '#lib/crypto/webhooks.js'

export const fields = [
  {
    id: 'body',
    type: 'textarea',
    label: 'Request body (raw)',
    default: '',
    required: true,
    rows: 6,
    placeholder: 'token=…&team_id=T1DC2JH3J&command=%2Fweather&text=94070',
  },
  {
    id: 'timestamp',
    type: 'text',
    label: 'X-Slack-Request-Timestamp header',
    default: '',
    required: true,
    placeholder: '1531420618',
  },
  { id: 'secret', type: 'text', label: 'Signing secret', default: '', required: true },
  {
    id: 'signature',
    type: 'text',
    label: 'X-Slack-Signature header',
    default: '',
    required: true,
    wide: true,
    placeholder: 'v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503',
  },
  {
    id: 'age',
    type: 'switch',
    label: 'Refuse timestamps more than 5 minutes away',
    default: false,
  },
]

export const outputs = [
  { id: 'verdict', label: 'Result', wide: true },
  { id: 'time', label: 'Signed at', wide: true },
]

export const outputLabel = 'Details'

const HINTS = [
  'The body must be the raw request body, byte for byte: still percent-encoded for slash commands, and not parsed and written out again for JSON.',
  'The secret must be the Signing Secret from the app’s Basic Information page, not a bot token, the client secret or the old verification token.',
  'The timestamp must be the X-Slack-Request-Timestamp header of this very request.',
]

export async function build(
  { body, timestamp: time, signature: header, secret, age },
  random,
  now,
) {
  const timestamp = readSlackTimestamp(time)
  const signature = readSlackSignature(header)
  const result = await checkSignature({
    secret,
    body,
    // Slack signs a version, the timestamp and the body, joined by colons.
    signedText: (text) => `v0:${timestamp}:${text}`,
    received: [signature],
  })
  return {
    ...signatureReport(result, {
      received: [signature],
      prefix: 'v0=',
      age: age ? { timestamp: Number(timestamp), now } : null,
      hints: HINTS,
    }),
    time: formatSignedAt(Number(timestamp)),
  }
}

// The test values from Slack's documentation.
const BODY =
  'token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c'
const SECRET = '8f742231b10e8888abcd99yyyzzz85a5'
const SIGNED = 'v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503'

export const examples = [
  {
    values: { body: BODY, timestamp: '1531420618', signature: SIGNED, secret: SECRET },
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503\nReceived signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503',
      time: '2018-07-12 18:36:58 UTC',
    },
  },
  {
    values: { body: BODY, timestamp: '1531420619', signature: SIGNED, secret: SECRET },
    output: {
      verdict: 'Not valid: the signature does not match this payload and secret.',
      text: 'Expected signature: v0=ffbf8ca586db401fa71716579fba59aea718787d68572406a7236da28a871144\nReceived signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503\n\nThings to check:\n- The body must be the raw request body, byte for byte: still percent-encoded for slash commands, and not parsed and written out again for JSON.\n- The secret must be the Signing Secret from the app’s Basic Information page, not a bot token, the client secret or the old verification token.\n- The timestamp must be the X-Slack-Request-Timestamp header of this very request.',
      time: '2018-07-12 18:36:59 UTC',
    },
  },
  {
    values: {
      body: `${BODY}\n`,
      timestamp: 'X-Slack-Request-Timestamp: 1531420618',
      signature: `X-Slack-Signature: ${SIGNED}`,
      secret: SECRET,
    },
    output: {
      verdict:
        'Valid when the payload is read without the line break at its end: the signature is right, and pasting changed the line breaks.',
      text: 'Expected signature: v0=cd6e978e01f84942f68ed6beb6ebb6b8211482e1482d56db2a154700186df710\nReceived signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503',
      time: '2018-07-12 18:36:58 UTC',
    },
  },
  {
    values: { body: BODY, timestamp: '1531420618', signature: SIGNED, secret: SECRET, age: true },
    now: '2018-07-12T18:38:00Z',
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503\nReceived signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503',
      time: '2018-07-12 18:36:58 UTC',
    },
  },
  {
    values: { body: BODY, timestamp: '1531420618', signature: SIGNED, secret: SECRET, age: true },
    output: {
      verdict:
        'The signature matches, but the request is dated 7 years ago: more than 5 minutes away, so the request would be refused as a replay.',
      text: 'Expected signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503\nReceived signature: v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503',
      time: '2018-07-12 18:36:58 UTC',
    },
  },
]

export const invalid = [
  { values: { body: BODY, timestamp: 'today', signature: SIGNED, secret: SECRET } },
  { values: { body: BODY, timestamp: '1531420618', signature: SIGNED.slice(3), secret: SECRET } },
  { values: { body: BODY, timestamp: '1531420618', signature: 'v0=a2114d57', secret: SECRET } },
  { values: { body: BODY, timestamp: '1531420618', signature: SIGNED, secret: '' } },
]
