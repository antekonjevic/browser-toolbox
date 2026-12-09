// SPF records (RFC 7208): which servers may send mail for a domain.
import { isAddressOrRange, isDomain } from '#lib/net/ip.js'
import { listItems } from '#lib/text/lists.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'TXT record value'

export const fields = [
  {
    id: 'mx',
    type: 'switch',
    label: 'The servers that receive this domain’s mail (mx)',
    default: true,
  },
  { id: 'a', type: 'switch', label: 'The server the domain itself points to (a)', default: false },
  {
    id: 'include',
    type: 'textarea',
    label: 'Mail services you send through (one domain per line)',
    default: '',
    placeholder: '_spf.google.com',
  },
  {
    id: 'ip4',
    type: 'textarea',
    label: 'IPv4 addresses or ranges (one per line)',
    default: '',
    placeholder: '203.0.113.0/24',
  },
  {
    id: 'ip6',
    type: 'textarea',
    label: 'IPv6 addresses or ranges (one per line)',
    default: '',
    placeholder: '2001:db8::/32',
  },
  {
    id: 'all',
    type: 'select',
    label: 'Mail from any other server',
    data: [
      { value: '~all', label: 'Mark as suspicious (~all, soft fail)' },
      { value: '-all', label: 'Reject (-all, fail)' },
      { value: '?all', label: 'No opinion (?all, neutral)' },
    ],
    default: '~all',
    wide: true,
  },
]

// Each mx, a and include costs the receiver a DNS lookup; more than 10 fails the whole record.
const MAX_LOOKUPS = 10

function checked(text, valid, problem) {
  return listItems(text).map((item) => {
    if (!valid(item)) throw new ToolError(`“${item}” ${problem}`)
    return item
  })
}

export function build({ mx, a, include, ip4, ip6, all }) {
  const includes = checked(include, isDomain, 'is not a domain name such as _spf.google.com.')
  const v4 = checked(
    ip4,
    (item) => isAddressOrRange(item, 4),
    'is not an IPv4 address or range such as 203.0.113.0/24.',
  )
  const v6 = checked(
    ip6,
    (item) => isAddressOrRange(item, 6),
    'is not an IPv6 address or range such as 2001:db8::/32.',
  )
  const lookups = Number(mx) + Number(a) + includes.length
  if (lookups > MAX_LOOKUPS) {
    throw new ToolError(
      `This record needs ${lookups} DNS lookups, and receivers stop at ${MAX_LOOKUPS}. Remove some services, or list their IP ranges instead.`,
    )
  }
  return [
    'v=spf1',
    mx && 'mx',
    a && 'a',
    ...v4.map((item) => `ip4:${item}`),
    ...v6.map((item) => `ip6:${item}`),
    ...includes.map((item) => `include:${item}`),
    all,
  ]
    .filter(Boolean)
    .join(' ')
}

export const examples = [
  {
    values: { include: '_spf.google.com\nsendgrid.net', ip4: '203.0.113.25' },
    output: 'v=spf1 mx ip4:203.0.113.25 include:_spf.google.com include:sendgrid.net ~all',
  },
  { values: { mx: false, all: '-all' }, output: 'v=spf1 -all' },
  {
    values: { a: true, ip4: '198.51.100.0/24', ip6: '2001:db8::/32', all: '?all' },
    output: 'v=spf1 mx a ip4:198.51.100.0/24 ip6:2001:db8::/32 ?all',
  },
]

export const invalid = [
  { values: { include: 'https://google.com' } },
  { values: { ip4: '203.0.113.0/40' } },
  { values: { ip6: '203.0.113.1' } },
  { values: { include: Array.from({ length: 10 }, (_, i) => `spf${i}.example.com`).join('\n') } },
]
