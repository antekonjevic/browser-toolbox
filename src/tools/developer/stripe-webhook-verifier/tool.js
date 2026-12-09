import {
  checkSignature,
  formatSignedAt,
  readStripeHeader,
  signatureReport,
} from '#lib/crypto/webhooks.js'

export const fields = [
  {
    id: 'payload',
    type: 'textarea',
    label: 'Payload (the raw request body)',
    default: '',
    required: true,
    rows: 6,
    placeholder: '{"id": "evt_…", "object": "event", …}',
  },
  {
    id: 'header',
    type: 'text',
    label: 'Stripe-Signature header',
    default: '',
    required: true,
    wide: true,
    placeholder: 't=1492774577,v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd',
  },
  {
    id: 'secret',
    type: 'text',
    label: 'Endpoint secret',
    default: '',
    required: true,
    placeholder: 'whsec_…',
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
  'The payload must be the raw request body, byte for byte. A body that was parsed as JSON and written out again no longer matches.',
  'The secret must be the signing secret of this endpoint (whsec_…), not an API key. Test mode, live mode and the Stripe CLI each have their own.',
  'The header must belong to this very request: every delivery and every retry is signed anew.',
]

export async function build({ payload, header, secret, age }, random, now) {
  const { timestamp, signatures } = readStripeHeader(header)
  const result = await checkSignature({
    secret,
    body: payload,
    // Stripe signs the timestamp, a dot and the body.
    signedText: (body) => `${timestamp}.${body}`,
    received: signatures,
  })
  return {
    ...signatureReport(result, {
      received: signatures,
      prefix: 'v1=',
      age: age ? { timestamp, now } : null,
      hints: HINTS,
    }),
    time: formatSignedAt(timestamp),
  }
}

const PAYLOAD =
  '{\n  "id": "evt_1NG8Du2eZvKYlo2CUI79vXWy",\n  "object": "event",\n  "type": "payment_intent.succeeded"\n}'
const SECRET = 'whsec_test_secret'
const SIGNED = 'v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb'

export const examples = [
  {
    values: { payload: PAYLOAD, header: `t=1765152000,${SIGNED}`, secret: SECRET },
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: { payload: PAYLOAD, header: `t=1765152000,${SIGNED}`, secret: 'whsec_another_secret' },
    output: {
      verdict: 'Not valid: the signature does not match this payload and secret.',
      text: 'Expected signature: v1=ebe6824363cf545fe2470f885855cd81e4183d6366519c0a4c0cca4423889220\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\n\nThings to check:\n- The payload must be the raw request body, byte for byte. A body that was parsed as JSON and written out again no longer matches.\n- The secret must be the signing secret of this endpoint (whsec_…), not an API key. Test mode, live mode and the Stripe CLI each have their own.\n- The header must belong to this very request: every delivery and every retry is signed anew.',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: {
      payload: `${PAYLOAD}\n`,
      header: `Stripe-Signature: t=1765152000,${SIGNED},v0=6ffbb59b2300aae63f272406069a9788598b792a944a07aba816edb039989a39`,
      secret: SECRET,
    },
    output: {
      verdict:
        'Valid when the payload is read without the line break at its end: the signature is right, and pasting changed the line breaks.',
      text: 'Expected signature: v1=e89b62b21286531a7109a3adcc090576720057eba69fabd6894acc1549b318c4\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: {
      payload: PAYLOAD,
      header: 't=1765152000,v1=e89b62b21286531a7109a3adcc090576720057eba69fabd6894acc1549b318c4',
      secret: SECRET,
    },
    output: {
      verdict:
        'Valid when the payload is read with a line break at its end: the signature is right, and pasting changed the line breaks.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=e89b62b21286531a7109a3adcc090576720057eba69fabd6894acc1549b318c4',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: {
      payload: PAYLOAD,
      header: 't=1765152000,v1=BF906AE3981C32F021DD87590CAAD6C0445D26027CC436C0EA4A255924141729',
      secret: SECRET,
    },
    output: {
      verdict:
        'Valid when the payload is read with Windows line breaks (CRLF): the signature is right, and pasting changed the line breaks.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=bf906ae3981c32f021dd87590caad6c0445d26027cc436c0ea4a255924141729',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: {
      payload: PAYLOAD,
      header: `t=1765152000,v1=${'0'.repeat(64)},${SIGNED}`,
      secret: ` ${SECRET} `,
    },
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=0000000000000000000000000000000000000000000000000000000000000000\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: { payload: PAYLOAD, header: `t=1765152000,${SIGNED}`, secret: SECRET, age: true },
    now: '2025-12-08T00:03:00Z',
    output: {
      verdict: 'Valid: the signature matches this payload and secret.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: { payload: PAYLOAD, header: `t=1765152000,${SIGNED}`, secret: SECRET, age: true },
    now: '2025-12-08T02:00:00Z',
    output: {
      verdict:
        'The signature matches, but the request is dated 2 hours ago: more than 5 minutes away, so the request would be refused as a replay.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: { payload: PAYLOAD, header: `t=1765152000,${SIGNED}`, secret: SECRET, age: true },
    now: '2025-12-07T23:00:00Z',
    output: {
      verdict:
        'The signature matches, but the request is dated in 1 hour: more than 5 minutes away, so the request would be refused as a replay.',
      text: 'Expected signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
  {
    values: {
      payload: 'something else',
      header: `t=1765152000,${SIGNED}`,
      secret: SECRET,
      age: true,
    },
    output: {
      verdict: 'Not valid: the signature does not match this payload and secret.',
      text: 'Expected signature: v1=40f380dbb131c225b428426cc085630fa16536cd334f4a3b156d1dbe7dd6fb25\nReceived signature: v1=4324821aa16df9f497a285e2769c019cffe8e8b797488fcdc2db30a6220885cb\n\nThings to check:\n- The payload must be the raw request body, byte for byte. A body that was parsed as JSON and written out again no longer matches.\n- The secret must be the signing secret of this endpoint (whsec_…), not an API key. Test mode, live mode and the Stripe CLI each have their own.\n- The header must belong to this very request: every delivery and every retry is signed anew.',
      time: '2025-12-08 00:00:00 UTC',
    },
  },
]

export const invalid = [
  { values: { payload: PAYLOAD, header: SIGNED, secret: SECRET } },
  { values: { payload: PAYLOAD, header: 't=yesterday,v1=abc', secret: SECRET } },
  { values: { payload: PAYLOAD, header: 't=1765152000', secret: SECRET } },
  { values: { payload: PAYLOAD, header: 't=1765152000,v1', secret: SECRET } },
  { values: { payload: PAYLOAD, header: 't=1765152000,v1=4324821a', secret: SECRET } },
  { values: { payload: PAYLOAD, header: `t=1765152000,${SIGNED}`, secret: '  ' } },
]
