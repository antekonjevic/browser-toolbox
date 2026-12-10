import { runPattern } from '#lib/text/patterns.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Result'

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
  { id: 'find', type: 'text', label: 'Find', default: '' },
  { id: 'replace', type: 'text', label: 'Replace with', default: '' },
  {
    id: 'regex',
    type: 'switch',
    label: 'Regular expression ($1 and \\n work in the replacement)',
    default: false,
  },
  { id: 'matchCase', type: 'switch', label: 'Match capitals exactly', default: false },
  { id: 'wholeWord', type: 'switch', label: 'Whole words only', default: false },
]

export const outputs = [{ id: 'count', label: 'Replacements' }]

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The pattern to search with, or a ToolError that says what is wrong with it. */
function pattern({ find, regex, matchCase, wholeWord }) {
  const source = regex ? find : escapeRegex(find)
  const flags = `g${matchCase ? '' : 'i'}${regex ? 'm' : ''}`
  // First with Unicode rules, where a word ends with its last letter in any
  // alphabet; then the older rules, which allow escapes such as \- .
  const attempts = [
    [wholeWord ? `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])` : source, `${flags}u`],
    [wholeWord ? `\\b(?:${source})\\b` : source, flags],
  ]
  let problem
  for (const [body, flag] of attempts) {
    try {
      return new RegExp(body, flag)
    } catch (error) {
      problem ??= error.message.split(': ').at(-1)
    }
  }
  throw new ToolError(`The regular expression is not valid: ${problem}`)
}

const ESCAPES = { n: '\n', t: '\t', '\\': '\\' }

export function build(values) {
  const { text, find, replace, regex } = values
  if (find === '') return { count: 0, text }
  const search = pattern(values)
  return runPattern(() => {
    const count = (text.match(search) ?? []).length
    if (!regex) return { count, text: text.replace(search, () => replace) }
    const replacement = replace.replace(/\\([nt\\])/g, (_, char) => ESCAPES[char])
    return { count, text: text.replace(search, replacement) }
  })
}

export const examples = [
  {
    values: {
      text: 'The colour of the sky is a colourful Colour.',
      find: 'colour',
      replace: 'color',
    },
    output: { count: 3, text: 'The color of the sky is a colorful color.' },
  },
  {
    values: {
      text: 'cat concat Cat cat.',
      find: 'cat',
      replace: '$dog',
      matchCase: true,
      wholeWord: true,
    },
    output: { count: 2, text: '$dog concat Cat $dog.' },
  },
  {
    values: {
      text: 'Lovelace, Ada\nHopper, Grace',
      find: '^(\\w+), (\\w+)$',
      replace: '$2 $1\\t(done)',
      regex: true,
    },
    output: { count: 2, text: 'Ada Lovelace\t(done)\nGrace Hopper\t(done)' },
  },
  {
    values: { text: 'a-b a_b', find: 'a\\-b', replace: 'ab', regex: true, wholeWord: true },
    output: { count: 1, text: 'ab a_b' },
  },
  {
    values: { text: 'No match here.', find: 'x+', replace: 'y', regex: true },
    output: { count: 0, text: 'No match here.' },
  },
  { values: { text: 'Nothing to find yet.' }, output: { count: 0, text: 'Nothing to find yet.' } },
]

export const invalid = [
  { values: { text: 'text', find: '(unclosed', regex: true } },
  // Valid, but too large for a browser to run.
  { values: { text: 'text', find: 'a'.repeat(300000), regex: true } },
]
