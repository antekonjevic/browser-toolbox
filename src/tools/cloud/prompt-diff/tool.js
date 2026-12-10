// Two versions of a prompt compared: the lines that changed, how much longer it got, and its placeholders.
import { compareTexts } from '#lib/text/diff.js'

export const fields = [
  {
    id: 'first',
    type: 'textarea',
    label: 'Original prompt',
    default: '',
    required: true,
    rows: 8,
    wide: false,
  },
  {
    id: 'second',
    type: 'textarea',
    label: 'Changed prompt',
    default: '',
    required: true,
    rows: 8,
    wide: false,
  },
  {
    id: 'ignoreSpace',
    type: 'switch',
    label: 'Ignore spaces at line ends and repeated spaces',
    default: false,
  },
  {
    id: 'changesOnly',
    type: 'switch',
    label: 'Hide unchanged lines, except 3 around each change',
    default: false,
  },
]

export const outputs = [
  { id: 'words', label: 'Words' },
  { id: 'characters', label: 'Characters' },
  { id: 'lines', label: 'Lines' },
  { id: 'placeholders', label: 'Placeholders', wide: true },
]

// ${name}, {{ name }} and {name}: what template languages fill in before a prompt is sent.
const PLACEHOLDER = /\$\{[A-Za-z_][\w.]*\}|\{\{\s*[\w.]+\s*\}\}|(?<![{$])\{[A-Za-z_]\w*\}(?!\})/g

/** The placeholders of a prompt, each once, in the order they first appear. */
export function placeholdersOf(text) {
  const found = (text.match(PLACEHOLDER) ?? []).map((one) => one.replace(/\s+/g, ''))
  return [...new Set(found)]
}

const count = (value) => value.toLocaleString('en-US')

/** A count before and after with an arrow between them, and the change: (+14). */
export function changeText(before, after) {
  const change = after - before
  const signed =
    change === 0 ? 'the same' : `${change > 0 ? '+' : '\u{2212}'}${count(Math.abs(change))}`
  return `${count(before)} \u{2192} ${count(after)} (${signed})`
}

function placeholdersText(first, second) {
  const [before, after] = [placeholdersOf(first), placeholdersOf(second)]
  if (before.length === 0 && after.length === 0) {
    return 'Neither prompt has placeholders such as {{name}}, {name} or ${name}.'
  }
  const removed = before.filter((one) => !after.includes(one))
  const added = after.filter((one) => !before.includes(one))
  if (removed.length === 0 && added.length === 0) {
    return `Both prompts have the same placeholders: ${before.join(', ')}.`
  }
  const kept = before.filter((one) => after.includes(one))
  return [
    removed.length > 0 && `Removed: ${removed.join(', ')}.`,
    added.length > 0 && `Added: ${added.join(', ')}.`,
    kept.length > 0 && `In both: ${kept.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ')
}

const words = (text) => text.split(/\s+/).filter(Boolean).length
const lines = (text) => text.split(/\r\n|\r|\n/).length

export function build({ first, second, ignoreSpace, changesOnly }) {
  const comparison = compareTexts(first, second, { ignoreSpace, changesOnly })
  return {
    ...comparison,
    summary: comparison.text === '' ? 'The two prompts are the same.' : comparison.summary,
    words: changeText(words(first), words(second)),
    characters: changeText([...first].length, [...second].length),
    lines: changeText(lines(first), lines(second)),
    placeholders: placeholdersText(first, second),
  }
}

const BEFORE =
  'You are a support assistant for {{product}}.\n\nAnswer in a {{tone}} tone.\nKeep answers short.\n\nQuestion: {question}'
const AFTER =
  'You are a support assistant for {{product}}.\n\nAnswer in the language of the question.\nKeep answers under 100 words.\nIf you are not sure, say so.\n\nQuestion: {question}'

export const examples = [
  {
    values: { first: BEFORE, second: AFTER },
    note: 'A support prompt that lost its tone, got a word limit and one new rule',
    includes: {
      added: 3,
      removed: 2,
      unchanged: 4,
      summary: '2 lines removed, 3 lines added, 4 lines unchanged.',
      approximate: false,
      words: '17 \u{2192} 28 (+11)',
      characters: '114 \u{2192} 166 (+52)',
      lines: '6 \u{2192} 7 (+1)',
      placeholders: 'Removed: {{tone}}. In both: {{product}}, {question}.',
    },
  },
  {
    values: { first: 'Summarize  the text. ', second: 'Summarize the text.', ignoreSpace: true },
    includes: {
      summary: 'The two prompts are the same.',
      text: '',
      words: '3 \u{2192} 3 (the same)',
      characters: '21 \u{2192} 19 (\u{2212}2)',
      lines: '1 \u{2192} 1 (the same)',
      placeholders: 'Neither prompt has placeholders such as {{name}}, {name} or ${name}.',
    },
  },
  {
    values: {
      first: 'Translate {{ text }} into ${language}.',
      second: 'Translate {{text}} into ${language}.\nReturn JSON like {"result": "..."}.',
    },
    includes: {
      added: 2,
      removed: 1,
      placeholders: 'Both prompts have the same placeholders: {{text}}, ${language}.',
    },
  },
  {
    values: { first: 'Write a poem.', second: 'Write a poem about {topic} for {audience}.' },
    includes: { placeholders: 'Added: {topic}, {audience}.', words: '3 \u{2192} 7 (+4)' },
  },
]
