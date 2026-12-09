import { branchName } from '#lib/text/branch-name.js'
import { listItems } from '#lib/text/lists.js'

export const inputLabel = 'Issue or task title'
export const outputLabel = 'Branch name'

const TYPES = ['feature', 'bugfix', 'hotfix', 'fix', 'chore', 'docs', 'refactor', 'test', 'release']

export const options = [
  {
    id: 'type',
    type: 'select',
    label: 'Type',
    data: [
      { value: '', label: 'None' },
      ...TYPES.map((type) => ({ value: type, label: `${type}/` })),
    ],
    default: 'feature',
  },
  { id: 'ticket', type: 'text', label: 'Ticket ID', default: '' },
  {
    id: 'separator',
    type: 'segmented',
    label: 'Between words',
    data: [
      { value: '-', label: 'Hyphen' },
      { value: '_', label: 'Underscore' },
    ],
    default: '-',
  },
  {
    id: 'maxLength',
    type: 'number',
    label: 'Maximum length',
    default: 60,
    min: 10,
    max: 200,
    integer: true,
  },
]

// One branch name for each line, so several titles can be pasted at once.
export const run = (input, options) =>
  listItems(input)
    .map((title) => branchName(title, options))
    .join('\n')

export const examples = [
  {
    input: 'Add “remember me” option to the login page',
    options: { type: 'feature', ticket: 'PROJ-123' },
    output: 'feature/PROJ-123-add-remember-me-option-to-the-login-page',
  },
  {
    input: 'Fix crash when the cart is empty\nUpdate README',
    options: { type: 'bugfix', separator: '_' },
    output: 'bugfix/fix_crash_when_the_cart_is_empty\nbugfix/update_readme',
  },
  {
    input: 'Refactor the payment service to support multiple currencies',
    options: { type: '', maxLength: 30 },
    output: 'refactor-the-payment-service',
  },
]

export const invalid = ['?!']
