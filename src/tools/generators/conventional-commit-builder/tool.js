// Commit messages in the Conventional Commits 1.0.0 format:
//   type(scope)!: description, an optional body, then footers.
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Commit message'

const TYPES = [
  ['feat', 'a new feature'],
  ['fix', 'a bug fix'],
  ['docs', 'documentation only'],
  ['style', 'formatting, no code change'],
  ['refactor', 'neither a fix nor a feature'],
  ['perf', 'a performance improvement'],
  ['test', 'adding or fixing tests'],
  ['build', 'build system or dependencies'],
  ['ci', 'CI configuration'],
  ['chore', 'other maintenance'],
  ['revert', 'reverts an earlier commit'],
]

export const fields = [
  {
    id: 'type',
    type: 'select',
    label: 'Type',
    data: TYPES.map(([type, meaning]) => ({ value: type, label: `${type}: ${meaning}` })),
    default: 'feat',
  },
  { id: 'scope', type: 'text', label: 'Scope (optional)', default: '', placeholder: 'api' },
  {
    id: 'description',
    type: 'text',
    label: 'Short description',
    default: '',
    placeholder: 'add pagination to the orders endpoint',
    required: true,
    wide: true,
  },
  { id: 'body', type: 'textarea', label: 'Body (optional)', default: '' },
  { id: 'breaking', type: 'switch', label: 'Breaking change', default: false },
  {
    id: 'breakingNote',
    type: 'text',
    label: 'What breaks',
    default: '',
    show: (values) => values.breaking,
  },
  {
    id: 'issues',
    type: 'text',
    label: 'Issues this closes (optional)',
    default: '',
    placeholder: '#123, #456',
    wide: true,
  },
]

export function build({ type, scope, description, body, breaking, breakingNote, issues }) {
  const where = scope.trim()
  if (where && !/^[\w./,-]+$/.test(where)) {
    throw new ToolError('A scope is one word without spaces or brackets, such as api or parser.')
  }
  const header = `${type}${where ? `(${where})` : ''}${breaking ? '!' : ''}: ${description.trim()}`
  const footers = []
  if (breaking && breakingNote.trim()) footers.push(`BREAKING CHANGE: ${breakingNote.trim()}`)
  for (const issue of issues.split(/[\s,]+/).filter(Boolean)) {
    // A bare number is an issue number; anything else (PROJ-12) is kept as written.
    footers.push(`Closes ${/^\d+$/.test(issue) ? `#${issue}` : issue}`)
  }
  return [header, body.trim(), footers.join('\n')].filter(Boolean).join('\n\n')
}

export const examples = [
  {
    values: {
      type: 'feat',
      scope: 'api',
      description: 'add pagination to the orders endpoint',
      body: 'Clients can now pass page and per_page.',
      breaking: true,
      breakingNote: 'the response is an object with an items array',
      issues: '#42',
    },
    output:
      'feat(api)!: add pagination to the orders endpoint\n\nClients can now pass page and per_page.\n\nBREAKING CHANGE: the response is an object with an items array\nCloses #42',
  },
  {
    values: { type: 'fix', description: 'handle an empty cart', issues: '12, PROJ-7' },
    output: 'fix: handle an empty cart\n\nCloses #12\nCloses PROJ-7',
  },
  {
    values: { type: 'docs', description: 'fix a typo', breaking: true },
    output: 'docs!: fix a typo',
  },
]

export const invalid = [{ values: { description: 'x', scope: 'two words' } }]
