// LDAP search filters (RFC 4515) from a list of conditions.
import { ToolError } from '#toolkit/tool-error.js'

// Active Directory's matching rules: a walk up the chain of groups, and "all of these bits".
const IN_CHAIN = '1.2.840.113556.1.4.1941'
const BIT_AND = '1.2.840.113556.1.4.803'

// [id, how it reads in the form, whether it takes a value]
export const OPERATORS = [
  ['equals', 'is', true],
  ['not', 'is not', true],
  ['starts', 'starts with', true],
  ['ends', 'ends with', true],
  ['contains', 'contains', true],
  ['pattern', 'matches (* stands for anything)', true],
  ['present', 'has any value', false],
  ['absent', 'has no value', false],
  ['atLeast', 'is at least', true],
  ['atMost', 'is at most', true],
  ['approx', 'sounds like', true],
  ['nested', 'is, through groups too (Active Directory)', true],
  ['bits', 'has all these bits (Active Directory)', true],
]

export const emptyCondition = () => ({ attribute: '', operator: 'equals', value: '' })

export const fields = [
  {
    id: 'match',
    type: 'segmented',
    label: 'An entry must match',
    data: [
      { value: 'all', label: 'All conditions (AND)' },
      { value: 'any', label: 'Any condition (OR)' },
      { value: 'none', label: 'No condition (NOT)' },
    ],
    default: 'all',
  },
  {
    id: 'conditions',
    type: 'items',
    label: 'Conditions',
    default: [
      { attribute: 'objectClass', operator: 'equals', value: 'person' },
      { attribute: 'mail', operator: 'present', value: '' },
    ],
  },
  { id: 'pretty', type: 'switch', label: 'One condition per line', default: false },
]

export const outputLabel = 'LDAP filter'

/** A value with the characters that mean something in a filter written as \xx. */
export function escapeValue(text, keepStars = false) {
  return text.replace(/[^]/g, (char) => {
    if (char === '*' && keepStars) return char
    return '*()\\\0'.includes(char) ? `\\${char.charCodeAt(0).toString(16).padStart(2, '0')}` : char
  })
}

function filterFor({ attribute, operator, value }, row) {
  const name = attribute.trim()
  // A name of letters, digits and hyphens with optional ;options, or a dotted number.
  if (!/^([a-z][a-z0-9-]*|\d+(\.\d+)+)(;[a-z0-9-]+)*$/i.test(name)) {
    throw new ToolError(
      `Condition ${row}: “${name}” is not an attribute name. Names such as cn, mail or sAMAccountName have letters, digits and hyphens only.`,
    )
  }
  const takesValue = OPERATORS.find(([id]) => id === operator)[2]
  if (takesValue && value === '') {
    throw new ToolError(`Condition ${row}: enter a value for ${name}, or choose “has any value”.`)
  }
  const escaped = escapeValue(value)
  switch (operator) {
    case 'not':
      return `(!(${name}=${escaped}))`
    case 'starts':
      return `(${name}=${escaped}*)`
    case 'ends':
      return `(${name}=*${escaped})`
    case 'contains':
      return `(${name}=*${escaped}*)`
    case 'pattern':
      return `(${name}=${escapeValue(value, true)})`
    case 'present':
      return `(${name}=*)`
    case 'absent':
      return `(!(${name}=*))`
    case 'atLeast':
      return `(${name}>=${escaped})`
    case 'atMost':
      return `(${name}<=${escaped})`
    case 'approx':
      return `(${name}~=${escaped})`
    case 'nested':
      return `(${name}:${IN_CHAIN}:=${escaped})`
    case 'bits':
      if (!/^\d+$/.test(value.trim())) {
        throw new ToolError(`Condition ${row}: the bits are a whole number, such as 2 or 512.`)
      }
      return `(${name}:${BIT_AND}:=${value.trim()})`
    default:
      return `(${name}=${escaped})`
  }
}

export function build({ match, conditions, pretty }) {
  // A row that was added and left empty is not a condition yet.
  const used = conditions
    .map((condition, i) => ({ ...condition, row: i + 1 }))
    .filter(({ attribute, value }) => attribute.trim() !== '' || value !== '')
  if (used.length === 0)
    throw new ToolError('Add at least one condition: an attribute and what it must be.')
  const parts = used.map((condition) => filterFor(condition, condition.row))
  const [open, close] = pretty ? ['\n', '\n'] : ['', '']
  const lines = parts.map((part) => (pretty ? `  ${part}` : part)).join(open)
  if (match === 'none') {
    // "None of these" is NOT around OR; for one condition, NOT alone.
    return parts.length === 1 ? `(!${parts[0]})` : `(!(|${parts.join('')}))`
  }
  if (parts.length === 1) return parts[0]
  return `(${match === 'all' ? '&' : '|'}${open}${lines}${close})`
}

const row = (attribute, operator, value = '') => ({ attribute, operator, value })

export const examples = [
  {
    values: {
      conditions: [
        row('objectClass', 'equals', 'person'),
        row('cn', 'starts', 'Ada'),
        row('mail', 'present'),
      ],
    },
    note: 'Conditions: objectClass is person, cn starts with Ada, mail has any value',
    output: '(&(objectClass=person)(cn=Ada*)(mail=*))',
  },
  {
    values: {
      match: 'any',
      conditions: [row('uid', 'equals', 'ada'), row('mail', 'equals', 'ada@example.com')],
    },
    note: 'Any condition',
    output: '(|(uid=ada)(mail=ada@example.com))',
  },
  {
    values: {
      match: 'none',
      conditions: [
        row('objectClass', 'equals', 'computer'),
        row('userAccountControl', 'bits', ' 2 '),
      ],
    },
    note: 'No condition',
    output: '(!(|(objectClass=computer)(userAccountControl:1.2.840.113556.1.4.803:=2)))',
  },
  {
    values: { match: 'none', conditions: [row('description', 'absent')] },
    note: 'One condition, negated',
    output: '(!(!(description=*)))',
  },
  {
    values: { conditions: [row(' cn ', 'equals', 'Smith (Jr.) * \\ co\0')] },
    note: 'Escaping',
    output: '(cn=Smith \\28Jr.\\29 \\2a \\5c co\\00)',
  },
  {
    values: {
      pretty: true,
      conditions: [
        row('sn', 'not', 'Test'),
        row('mail', 'ends', '@example.com'),
        row('title', 'contains', 'Engineer'),
        row('cn', 'pattern', 'A*a (L*)'),
        row('uidNumber', 'atLeast', '1000'),
        row('uidNumber', 'atMost', '1999'),
        row('givenName', 'approx', 'Jon'),
        row('memberOf', 'nested', 'CN=Staff,OU=Groups,DC=example,DC=com'),
        row('2.5.4.3;lang-en', 'equals', 'Ada'),
        row('', 'equals', ''),
      ],
    },
    note: 'Every kind of condition',
    output:
      '(&\n  (!(sn=Test))\n  (mail=*@example.com)\n  (title=*Engineer*)\n  (cn=A*a \\28L*\\29)\n  (uidNumber>=1000)\n  (uidNumber<=1999)\n  (givenName~=Jon)\n  (memberOf:1.2.840.113556.1.4.1941:=CN=Staff,OU=Groups,DC=example,DC=com)\n  (2.5.4.3;lang-en=Ada)\n)',
  },
  {
    values: { pretty: true, conditions: [row('cn', 'equals', 'José Ünïcode')] },
    note: 'One condition',
    output: '(cn=José Ünïcode)',
  },
  {
    values: {},
    note: 'The conditions the form starts with',
    output: '(&(objectClass=person)(mail=*))',
  },
]

export const invalid = [
  { values: { conditions: [] } },
  { values: { conditions: [row('', 'equals', '')] } },
  { values: { conditions: [row('given name', 'equals', 'Ada')] } },
  { values: { conditions: [row('', 'equals', 'Ada')] } },
  { values: { conditions: [row('cn', 'equals', '')] } },
  { values: { conditions: [row('userAccountControl', 'bits', 'two')] } },
]
