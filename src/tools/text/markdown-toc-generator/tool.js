import { marked } from 'marked'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Markdown'
export const outputLabel = 'Table of contents'

const LEVELS = [1, 2, 3, 4, 5, 6].map((level) => ({
  value: String(level),
  label: `Level ${level} (${'#'.repeat(level)})`,
}))

export const options = [
  { id: 'from', type: 'select', label: 'From heading', data: LEVELS, default: '1' },
  { id: 'to', type: 'select', label: 'To heading', data: LEVELS, default: '6' },
  {
    id: 'bullet',
    type: 'select',
    label: 'List style',
    data: [
      { value: '-', label: '- Hyphens' },
      { value: '*', label: '* Asterisks' },
      { value: '1.', label: '1. Numbers' },
    ],
    default: '-',
  },
  { id: 'links', type: 'switch', label: 'Link each entry to its heading', default: true },
]

/** The text of a heading without its formatting: "**Setup** with `npm`" → "Setup with npm". */
function plain(tokens) {
  return tokens
    .map((token) => {
      if (token.type === 'html') return ''
      if (token.type === 'br') return ' '
      return token.tokens && token.type !== 'image' ? plain(token.tokens) : token.text
    })
    .join('')
}

/**
 * The anchor GitHub and GitLab give a heading: lowercase, punctuation
 * removed, spaces as hyphens, and a number after a repeated heading.
 */
function anchor(text, used) {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-')
  const times = used.get(base) ?? 0
  used.set(base, times + 1)
  return times === 0 ? base : `${base}-${times}`
}

/** The headings of a Markdown text: { depth, text, anchor }. */
export function headings(markdown) {
  const used = new Map()
  return marked
    .lexer(markdown)
    .filter((token) => token.type === 'heading')
    .map((token) => {
      const text = plain(token.tokens).trim()
      return { depth: token.depth, text, anchor: anchor(text, used) }
    })
}

export function run(input, { from, to, bullet, links }) {
  const [first, last] = [Number(from), Number(to)]
  if (first > last)
    throw new ToolError('"From heading" cannot be a deeper level than "To heading".')
  // Anchors count repeats over the whole document, so they are made before filtering.
  const entries = headings(input).filter(({ depth }) => depth >= first && depth <= last)
  if (entries.length === 0) {
    const range = first === last ? `of level ${first}` : `from level ${first} to ${last}`
    throw new ToolError(`There are no headings ${range} in this text.`)
  }
  // An entry is nested under the nearest heading above it with a higher level.
  const open = []
  const indent = ' '.repeat(bullet.length + 1)
  return entries
    .map(({ depth, text, anchor }) => {
      while (open.length > 0 && open.at(-1) >= depth) open.pop()
      const level = open.length
      open.push(depth)
      const label = links ? `[${text.replace(/[[\]]/g, '\\$&')}](#${anchor})` : text
      return `${indent.repeat(level)}${bullet} ${label}`
    })
    .join('\n')
}

export const examples = [
  {
    input:
      '# Project\n\nIntro text.\n\n## Getting started\n\n### Install with `npm`\n\n### Usage & options\n\n## FAQ\n\n```\n# not a heading\n```\n\n#### Deep **detail**\n\n## FAQ\n',
    output:
      '- [Project](#project)\n  - [Getting started](#getting-started)\n    - [Install with npm](#install-with-npm)\n    - [Usage & options](#usage--options)\n  - [FAQ](#faq)\n    - [Deep detail](#deep-detail)\n  - [FAQ](#faq-1)',
  },
  {
    input: 'Title\n=====\n\n## Setup\n\n### Step [one](https://example.com)\n\n## Notes [1]\n',
    options: { from: '2', bullet: '1.', links: false },
    output: '1. Setup\n   1. Step one\n1. Notes [1]',
  },
  {
    input: '# A\n## B <kbd>Ctrl</kbd> two\n\nC  \nd\n---\n',
    options: { from: '2', to: '2', bullet: '*' },
    output: '* [B Ctrl two](#b-ctrl-two)\n* [C d](#c-d)',
  },
]

export const invalid = [
  'A text without headings.',
  { input: '# Only a title', options: { from: '2' } },
  { input: '# Only a title', options: { from: '3', to: '3' } },
  { input: '# Title', options: { from: '4', to: '2' } },
]
