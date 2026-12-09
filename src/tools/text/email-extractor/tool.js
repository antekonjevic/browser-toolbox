import { SORT_FIELD, UNIQUE_FIELD, foundList } from '#lib/text/extract.js'

export const inputLabel = 'Text'
export const outputLabel = 'Email addresses'

export const options = [
  UNIQUE_FIELD,
  SORT_FIELD,
  { id: 'lowercase', type: 'switch', label: 'Write in lowercase', default: false },
  {
    id: 'separator',
    type: 'select',
    label: 'Separate with',
    data: [
      { value: '\n', label: 'A new line' },
      { value: ', ', label: 'A comma' },
      { value: '; ', label: 'A semicolon' },
    ],
    default: '\n',
  },
]

const LOCAL = /[A-Za-z0-9._%+-]/
const DOMAIN = /[A-Za-z0-9.-]/
const VALID_DOMAIN = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

/**
 * Every email address in a text. Looks around each @ sign, which stays fast
 * however long the text is.
 */
export function findEmails(text) {
  const found = []
  let at = text.indexOf('@')
  while (at !== -1) {
    let start = at
    while (start > 0 && LOCAL.test(text[start - 1])) start--
    let end = at + 1
    while (end < text.length && DOMAIN.test(text[end])) end++
    // A sentence can end right after an address, and a name can't start with a dot.
    const local = text.slice(start, at).replace(/^\.+/, '')
    const domain = text.slice(at + 1, end).replace(/[.-]+$/, '')
    if (local !== '' && !local.endsWith('.') && VALID_DOMAIN.test(domain)) {
      found.push(`${local}@${domain}`)
    }
    at = text.indexOf('@', end)
  }
  return found
}

export function run(input, { unique, sort, lowercase, separator }) {
  const emails = findEmails(input).map((email) => (lowercase ? email.toLowerCase() : email))
  return foundList(emails, { unique, sort }, 'There is no email address in this text.').join(
    separator,
  )
}

export const examples = [
  {
    input:
      'Write to Ada.Lovelace@example.com or support@example.co.uk. Billing: <billing+invoices@example.com>, and again ada.lovelace@example.com.',
    output: 'Ada.Lovelace@example.com\nsupport@example.co.uk\nbilling+invoices@example.com',
  },
  {
    input: 'to: zoe@example.org; cc: Ben@Example.org, amy@example.org',
    options: { sort: true, lowercase: true, separator: ', ' },
    output: 'amy@example.org, ben@example.org, zoe@example.org',
  },
  {
    input:
      'Not addresses: @handle, user@localhost, a@b.c, .@example.com. But this is: x_1@sub.example.io.',
    options: { unique: false, separator: '; ' },
    output: 'x_1@sub.example.io',
  },
]

export const invalid = ['No address here, only an @ sign.']
