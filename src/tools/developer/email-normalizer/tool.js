import { splitLines } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Email addresses'
export const outputLabel = 'Normalized'

export const options = [
  {
    id: 'plus',
    type: 'select',
    label: 'Remove +tags',
    data: [
      { value: 'known', label: 'Where the provider ignores them' },
      { value: 'all', label: 'Everywhere' },
      { value: 'never', label: 'Never' },
    ],
    default: 'known',
  },
  { id: 'dots', type: 'switch', label: 'Remove dots at Gmail', default: true },
  { id: 'lowercase', type: 'switch', label: 'Lowercase the name before the @', default: true },
  { id: 'unique', type: 'switch', label: 'Leave out repeats', default: false },
]

// Domains that are another name for the same mailboxes.
const SAME = { 'googlemail.com': 'gmail.com' }
// Providers that deliver name+anything@ to name@.
const PLUS = new Set([
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'fastmail.com',
  'fastmail.fm',
  'proton.me',
  'protonmail.com',
  'pm.me',
])

/** The mailbox an address reaches, by the rules of its provider. */
export function normalizeEmail(text, { plus, dots, lowercase }) {
  // "Ada <ada@example.com>" and mailto: links are common in pasted lists.
  const address = (/<([^<>]+)>\s*$/.exec(text)?.[1] ?? text).trim().replace(/^mailto:/i, '')
  const at = address.lastIndexOf('@')
  const [name, host] = [
    address.slice(0, at),
    address
      .slice(at + 1)
      .toLowerCase()
      .replace(/\.$/, ''),
  ]
  if (at < 1 || !/^[^\s@]+$/.test(name) || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) {
    throw new ToolError(`“${text.trim()}” is not an email address.`)
  }
  const domain = SAME[host] ?? host
  let local = lowercase ? name.toLowerCase() : name
  if (plus === 'all' || (plus === 'known' && PLUS.has(domain))) local = local.split('+')[0] || local
  // Gmail ignores dots in the name: a.da and ada are one mailbox.
  if (dots && domain === 'gmail.com') local = local.replace(/\./g, '')
  return `${local}@${domain}`
}

export function run(input, { unique, ...rules }) {
  const lines = splitLines(input)
  const seen = new Set()
  const out = []
  lines.forEach((line, i) => {
    if (line.trim() === '') {
      if (!unique) out.push('')
      return
    }
    let address
    try {
      address = normalizeEmail(line, rules)
    } catch (error) {
      if (lines.length > 1) error.message = `Line ${i + 1}: ${error.message}`
      throw error
    }
    if (unique && seen.has(address)) return
    seen.add(address)
    out.push(address)
  })
  return out.join('\n')
}

export const examples = [
  { input: 'Ada.Lovelace+newsletter@GoogleMail.com', output: 'adalovelace@gmail.com' },
  {
    input:
      'a.d.a+shop@gmail.com\nAda <ADA@Gmail.com>\n\nmailto:grace+work@outlook.com\ngrace+work@example.org\nfirst.last@example.org.\n+odd@gmail.com',
    output:
      'ada@gmail.com\nada@gmail.com\n\ngrace@outlook.com\ngrace+work@example.org\nfirst.last@example.org\n+odd@gmail.com',
  },
  {
    input: 'A.da+x@gmail.com\nada@gmail.com\n\nGrace+a@Example.org\ngrace@example.org',
    options: { plus: 'all', unique: true },
    output: 'ada@gmail.com\ngrace@example.org',
  },
  {
    input: 'A.da+x@gmail.com\nGrace+a@Example.org',
    options: { plus: 'never', dots: false, lowercase: false },
    output: 'A.da+x@gmail.com\nGrace+a@example.org',
  },
]

export const invalid = [
  'not an email',
  '@example.com',
  'ada@localhost',
  'a b@example.com',
  'ada@example.com\nnope',
]
