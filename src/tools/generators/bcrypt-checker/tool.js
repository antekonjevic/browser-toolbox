import { bcryptVerify } from '#lib/crypto/bcrypt.js'
import { onlyLatest } from '#toolkit/latest.js'

export const fields = [
  { id: 'password', type: 'text', label: 'Password', default: '', required: true, wide: true },
  {
    id: 'hash',
    type: 'text',
    label: 'Bcrypt hash',
    default: '',
    placeholder: '$2b$10$…',
    required: true,
    wide: true,
  },
]

// Checking costs as much as hashing, and typing starts a check for every keystroke.
export const build = onlyLatest(({ password, hash }) => bcryptVerify(password, hash), {
  skipped: undefined,
})

const HASH = '$2b$10$atB7MU/uqIk9eMzRFj5l9.wlQ6Po.AoazMzDJlYtcygARTVzDCWOK'

export const examples = [
  {
    values: { password: 'correct horse battery staple', hash: HASH },
    output: { match: true, version: '2b', cost: 10 },
  },
  {
    values: { password: 'correct horse battery stapler', hash: HASH },
    output: { match: false, version: '2b', cost: 10 },
  },
]

export const invalid = [
  { values: { password: 'x', hash: 'not a hash' } },
  { values: { password: 'x'.repeat(80), hash: HASH } },
]
