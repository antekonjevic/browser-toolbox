// DMARC records (RFC 7489): what receivers do with mail that fails SPF and
// DKIM, and where they send reports.
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'TXT record value'

const POLICIES = [
  { value: 'none', label: 'Only report (none)' },
  { value: 'quarantine', label: 'Send to spam (quarantine)' },
  { value: 'reject', label: 'Reject' },
]
const ALIGNMENT = [
  { value: 'r', label: 'Relaxed' },
  { value: 's', label: 'Strict' },
]

export const fields = [
  {
    id: 'policy',
    type: 'select',
    label: 'Mail that fails the checks',
    data: POLICIES,
    default: 'none',
  },
  {
    id: 'subdomainPolicy',
    type: 'select',
    label: 'Failing mail from subdomains',
    data: [{ value: '', label: 'Same as the domain' }, ...POLICIES],
    default: '',
  },
  {
    id: 'rua',
    type: 'text',
    label: 'Send daily summary reports to',
    default: '',
    placeholder: 'dmarc@example.com',
    wide: true,
  },
  {
    id: 'ruf',
    type: 'text',
    label: 'Send a report on each failure to (optional)',
    default: '',
    wide: true,
  },
  {
    id: 'percent',
    type: 'number',
    label: 'Apply the policy to',
    default: 100,
    min: 0,
    max: 100,
    integer: true,
    suffix: '%',
  },
  { id: 'dkim', type: 'segmented', label: 'DKIM domain match', data: ALIGNMENT, default: 'r' },
  { id: 'spf', type: 'segmented', label: 'SPF domain match', data: ALIGNMENT, default: 'r' },
]

/** Addresses separated by commas or spaces, as a list of mailto: links. */
function mailboxes(text) {
  return text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((address) => {
      const email = address.replace(/^mailto:/i, '')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ToolError(`“${address}” is not an email address.`)
      }
      return `mailto:${email}`
    })
    .join(',')
}

/** Only tags that differ from the defaults are written, as mail providers do. */
export function build({ policy, subdomainPolicy, rua, ruf, percent, dkim, spf }) {
  const tags = [
    ['v', 'DMARC1'],
    ['p', policy],
    ['sp', subdomainPolicy],
    ['pct', percent === 100 ? '' : percent],
    ['rua', mailboxes(rua)],
    ['ruf', mailboxes(ruf)],
    ['adkim', dkim === 'r' ? '' : dkim],
    ['aspf', spf === 'r' ? '' : spf],
  ]
  return tags
    .filter(([, value]) => value !== '')
    .map(([tag, value]) => `${tag}=${value}`)
    .join('; ')
}

export const examples = [
  {
    values: { policy: 'quarantine', rua: 'dmarc@example.com' },
    output: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@example.com',
  },
  { values: {}, output: 'v=DMARC1; p=none' },
  {
    values: {
      policy: 'reject',
      subdomainPolicy: 'quarantine',
      rua: 'a@example.com, mailto:b@example.org',
      ruf: 'forensics@example.com',
      percent: 25,
      dkim: 's',
      spf: 's',
    },
    output:
      'v=DMARC1; p=reject; sp=quarantine; pct=25; rua=mailto:a@example.com,mailto:b@example.org; ruf=mailto:forensics@example.com; adkim=s; aspf=s',
  },
  { values: { percent: 0 }, output: 'v=DMARC1; p=none; pct=0' },
]

export const invalid = [{ values: { rua: 'not-an-email' } }, { values: { ruf: 'a@b' } }]
