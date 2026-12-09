import { checkSignature, readGithubSignature, signatureReport } from '#lib/crypto/webhooks.js'

export const fields = [
  {
    id: 'payload',
    type: 'textarea',
    label: 'Payload (the raw request body)',
    default: '',
    required: true,
    rows: 6,
    placeholder: '{"action": "opened", "number": 1, …}',
  },
  {
    id: 'signature',
    type: 'text',
    label: 'X-Hub-Signature-256 header',
    default: '',
    required: true,
    wide: true,
    placeholder: 'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17',
    description: 'The older X-Hub-Signature header (sha1=…) is checked too',
  },
  { id: 'secret', type: 'text', label: 'Webhook secret', default: '', required: true },
]

export const outputs = [
  { id: 'verdict', label: 'Result', wide: true },
  { id: 'algorithm', label: 'Signed with', wide: true },
]

export const outputLabel = 'Details'

const HINTS = [
  'The payload must be the raw request body, byte for byte. A body that was parsed as JSON and written out again no longer matches.',
  'The secret must be the one typed into this webhook’s settings on GitHub. A webhook saved without a secret sends no signature at all.',
  'With the content type application/x-www-form-urlencoded, the signed body starts with payload= and is percent-encoded.',
]

export async function build({ payload, signature: header, secret }) {
  const { algorithm, signature } = readGithubSignature(header)
  const result = await checkSignature({ algorithm, secret, body: payload, received: [signature] })
  const prefix = algorithm === 'SHA-256' ? 'sha256=' : 'sha1='
  return {
    ...signatureReport(result, { received: [signature], prefix, hints: HINTS }),
    algorithm:
      algorithm === 'SHA-256'
        ? 'HMAC-SHA256'
        : 'HMAC-SHA1 (the older header; GitHub recommends X-Hub-Signature-256)',
  }
}

// The test values from GitHub's documentation.
const SECRET = "It's a Secret to Everybody"
const SIGNED = 'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17'

export const examples = [
  {
    values: { payload: 'Hello, World!', signature: SIGNED, secret: SECRET },
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17\nReceived signature: sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17',
      algorithm: 'HMAC-SHA256',
    },
  },
  {
    values: { payload: 'Hello, World?', signature: SIGNED, secret: SECRET },
    output: {
      verdict: 'Not valid: the signature does not match this payload and secret.',
      text: 'Expected signature: sha256=319468fd7ae6faec323482b683bcff145fe8b1fc66e17a0bc724cf6d0de2f22f\nReceived signature: sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17\n\nThings to check:\n- The payload must be the raw request body, byte for byte. A body that was parsed as JSON and written out again no longer matches.\n- The secret must be the one typed into this webhook’s settings on GitHub. A webhook saved without a secret sends no signature at all.\n- With the content type application/x-www-form-urlencoded, the signed body starts with payload= and is percent-encoded.',
      algorithm: 'HMAC-SHA256',
    },
  },
  {
    values: {
      payload: 'Hello, World!\n',
      signature: `X-Hub-Signature-256: ${SIGNED.toUpperCase().replace('SHA256', 'sha256')}`,
      secret: SECRET,
    },
    output: {
      verdict:
        'Valid when the payload is read without the line break at its end: the signature is right, and pasting changed the line breaks.',
      text: 'Expected signature: sha256=8fde2e970f9163923fb1cb61bb945626ff2b4091d87e622ee3ad600160592325\nReceived signature: sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17',
      algorithm: 'HMAC-SHA256',
    },
  },
  {
    values: {
      payload: 'Hello, World!',
      signature: 'X-Hub-Signature: sha1=01dc10d0c83e72ed246219cdd91669667fe2ca59',
      secret: SECRET,
    },
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: sha1=01dc10d0c83e72ed246219cdd91669667fe2ca59\nReceived signature: sha1=01dc10d0c83e72ed246219cdd91669667fe2ca59',
      algorithm: 'HMAC-SHA1 (the older header; GitHub recommends X-Hub-Signature-256)',
    },
  },
  {
    values: {
      payload: 'Hello, World!',
      signature: 'sha1=01dc10d0c83e72ed246219cdd91669667fe2ca50',
      secret: SECRET,
    },
    includes: { verdict: 'Not valid: the signature does not match this payload and secret.' },
  },
]

export const invalid = [
  {
    values: {
      payload: 'Hello, World!',
      signature: '757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17',
      secret: SECRET,
    },
  },
  { values: { payload: 'Hello, World!', signature: 'sha256=757107ea', secret: SECRET } },
  {
    values: {
      payload: 'Hello, World!',
      signature: 'sha1=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17',
      secret: SECRET,
    },
  },
  { values: { payload: 'Hello, World!', signature: 'sha512=abc', secret: SECRET } },
  { values: { payload: 'Hello, World!', signature: SIGNED, secret: ' ' } },
]
