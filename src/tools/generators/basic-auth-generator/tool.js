// HTTP Basic authentication (RFC 7617): "user:password" as Base64.
import { encodeText } from '#lib/binary/base64.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Header'

export const fields = [
  { id: 'username', type: 'text', label: 'Username', default: '', required: true },
  { id: 'password', type: 'text', label: 'Password', default: '' },
  {
    id: 'format',
    type: 'select',
    label: 'Show as',
    data: [
      { value: 'header', label: 'HTTP header' },
      { value: 'curl', label: 'curl command' },
      { value: 'token', label: 'Base64 value only' },
    ],
    default: 'header',
    wide: true,
  },
]

export function build({ username, password, format }) {
  if (username.includes(':')) {
    throw new ToolError(
      'A username cannot contain a colon: it separates the name from the password.',
    )
  }
  const token = encodeText(`${username}:${password}`)
  if (format === 'token') return token
  const header = `Authorization: Basic ${token}`
  return format === 'curl' ? `curl -H "${header}" https://example.com/` : header
}

export const examples = [
  // The example of RFC 7617.
  {
    values: { username: 'Aladdin', password: 'open sesame' },
    output: 'Authorization: Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==',
  },
  {
    values: { username: 'api', password: 'pässwörd', format: 'curl' },
    output: 'curl -H "Authorization: Basic YXBpOnDDpHNzd8O2cmQ=" https://example.com/',
  },
  { values: { username: 'user', format: 'token' }, output: 'dXNlcjo=' },
]

export const invalid = [{ values: { username: 'a:b', password: 'c' } }]
