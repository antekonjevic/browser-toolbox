import { runPattern } from '#lib/text/patterns.js'
import { FLAGS, explainRegex, formatExplanation } from '#lib/text/regex-explain.js'
import { markParts } from '#toolkit/mark-parts.js'
import { ToolError } from '#toolkit/tool-error.js'

// More matches than this are counted, but not marked or listed.
const SHOWN = 1000

export const fields = [
  {
    id: 'pattern',
    type: 'text',
    label: 'Regular expression',
    default: '',
    required: true,
    wide: true,
    placeholder: '\\b\\d{4}-\\d{2}-\\d{2}\\b',
    description: 'With or without the slashes around it: \\d+ or /\\d+/g',
  },
  {
    id: 'flags',
    type: 'chips',
    label: 'Flags',
    data: [
      { value: 'g', label: 'g: every match' },
      { value: 'i', label: 'i: ignore case' },
      { value: 'm', label: 'm: ^ and $ at every line' },
      { value: 's', label: 's: dot matches line breaks' },
      { value: 'u', label: 'u: Unicode' },
    ],
    default: ['g'],
  },
  { id: 'text', type: 'textarea', label: 'Text to test', default: '', required: true, rows: 6 },
]

export const outputs = [
  { id: 'matches', label: 'Matches' },
  { id: 'groups', label: 'Groups in the pattern' },
  { id: 'flags', label: 'Flags used' },
]

export const highlightsLabel = 'Matches in the text'
export const placeholder = 'The text shows here, with every match marked.'
export const outputLabel = 'Match details'

/** The pattern and its flags; a pattern may be written as a literal, /…/flags. */
function readPattern(pattern, chosen) {
  const literal = /^\/(.+)\/([a-z]*)$/s.exec(pattern.trim())
  const source = literal ? literal[1] : pattern
  const written = literal ? literal[2] : ''
  // A flag written twice stays written twice, so that the mistake is reported.
  const flags = written + chosen.filter((flag) => !written.includes(flag)).join('')
  try {
    return new RegExp(source, flags)
  } catch (error) {
    // Browsers put the whole pattern in front of what is wrong with it.
    const reason = error.message.replace(/^Invalid regular expression: \/.*\/[a-z]*: /s, '')
    throw new ToolError(`This regular expression is not valid: ${reason}.`)
  }
}

/** The names of the numbered groups that have one, read from the pattern. */
function groupNames(source) {
  const names = []
  let number = 0
  // Escapes and sets are stepped over: a bracket inside them opens no group.
  const pieces = source.matchAll(/\\.|\[(?:\\.|[^\]])*\]|\(\?<([^>=!][^>]*)>|(\((?!\?))/gs)
  for (const [, name, plain] of pieces) {
    if (name || plain) number++
    if (name) names[number] = name
  }
  return names
}

function describeMatch(match, number, names) {
  const lines = [
    `Match ${number} (index ${match.index}, length ${match[0].length}): ${JSON.stringify(match[0])}`,
  ]
  for (let i = 1; i < match.length; i++) {
    const value = match[i] === undefined ? 'took no part in the match' : JSON.stringify(match[i])
    lines.push(`  Group ${i}${names[i] ? ` (${names[i]})` : ''}: ${value}`)
  }
  return lines.join('\n')
}

function test({ pattern, flags, text }) {
  const regex = readPattern(pattern, flags)
  const names = groupNames(regex.source)
  // An empty alternative always matches, and its result has a place for every group.
  const groups =
    new RegExp(`${regex.source}|`, regex.flags.replace(/[gy]/g, '')).exec('').length - 1
  const found = regex.global ? [...text.matchAll(regex)] : [regex.exec(text)].filter(Boolean)
  const listed = found.slice(0, SHOWN)
  const details = listed.map((match, i) => describeMatch(match, i + 1, names))
  if (found.length > SHOWN) details.push(`… and ${found.length - SHOWN} more matches.`)
  if (found.length > 0 && !regex.global) {
    details.push('Without the g flag, only the first match is looked for.')
  }
  const marks = listed.map((match, i) => ({
    from: match.index,
    to: match.index + match[0].length,
    mark: `Match ${i + 1}`,
  }))
  return {
    matches: found.length,
    groups,
    flags: regex.flags === '' ? null : regex.flags,
    // A match of no characters has nothing to mark.
    parts: markParts(
      text,
      marks.filter(({ from, to }) => to > from),
    ),
    text: found.length > 0 ? details.join('\n') : 'No match.',
    explanation: [
      formatExplanation(explainRegex(regex.source, regex.flags)),
      ...(regex.flags === '' ? [] : ['', 'Flags:']),
      ...[...regex.flags].map((flag) => `${flag}  ${FLAGS[flag]}`),
    ].join('\n'),
  }
}

export const build = (values) => runPattern(() => test(values))

const LOG = 'Released 2024-03-15, patched 2024-11-02.'

export const examples = [
  {
    values: { pattern: '(\\d{4})-(\\d{2})-(\\d{2})', text: LOG },
    output: {
      matches: 2,
      groups: 3,
      flags: 'g',
      parts: [
        { text: 'Released ' },
        { text: '2024-03-15', mark: 'Match 1' },
        { text: ', patched ' },
        { text: '2024-11-02', mark: 'Match 2' },
        { text: '.' },
      ],
      text: 'Match 1 (index 9, length 10): "2024-03-15"\n  Group 1: "2024"\n  Group 2: "03"\n  Group 3: "15"\nMatch 2 (index 29, length 10): "2024-11-02"\n  Group 1: "2024"\n  Group 2: "11"\n  Group 3: "02"',
      explanation:
        '(        group 1:\n  \\d{4}  a digit (0 to 9), 4 times\n)        end of group 1\n-        the character "-"\n(        group 2:\n  \\d{2}  a digit (0 to 9), 2 times\n)        end of group 2\n-        the character "-"\n(        group 3:\n  \\d{2}  a digit (0 to 9), 2 times\n)        end of group 3\n\nFlags:\ng  find every match, not only the first',
    },
  },
  {
    values: { pattern: '/(?<year>\\d{4})-(?<month>\\d{2})/', flags: [], text: LOG },
    output: {
      matches: 1,
      groups: 2,
      flags: null,
      parts: [
        { text: 'Released ' },
        { text: '2024-03', mark: 'Match 1' },
        { text: '-15, patched 2024-11-02.' },
      ],
      text: 'Match 1 (index 9, length 7): "2024-03"\n  Group 1 (year): "2024"\n  Group 2 (month): "03"\nWithout the g flag, only the first match is looked for.',
      explanation:
        '(?<year>   group 1, named "year":\n  \\d{4}    a digit (0 to 9), 4 times\n)          end of group 1\n-          the character "-"\n(?<month>  group 2, named "month":\n  \\d{2}    a digit (0 to 9), 2 times\n)          end of group 2',
    },
  },
  {
    values: {
      pattern: '/colou?r(s)?|grey/gi',
      flags: ['m'],
      text: 'Color, colours\nGREY and gray',
    },
    output: {
      matches: 3,
      groups: 1,
      flags: 'gim',
      parts: [
        { text: 'Color', mark: 'Match 1' },
        { text: ', ' },
        { text: 'colours', mark: 'Match 2' },
        { text: '\n' },
        { text: 'GREY', mark: 'Match 3' },
        { text: ' and gray' },
      ],
      text: 'Match 1 (index 0, length 5): "Color"\n  Group 1: took no part in the match\nMatch 2 (index 7, length 7): "colours"\n  Group 1: "s"\nMatch 3 (index 15, length 4): "GREY"\n  Group 1: took no part in the match',
      explanation:
        'colo  the text "colo"\nu?    the character "u", optional\nr     the character "r"\n(     group 1:\n  s   the character "s"\n)?    end of group 1, optional\n|     or\ngrey  the text "grey"\n\nFlags:\ng  find every match, not only the first\ni  upper and lower case count as the same\nm  ^ and $ also match at the start and end of every line',
    },
  },
  {
    values: { pattern: '^\\s*$', flags: ['g', 'm'], text: 'one\n\ntwo\n  \nthree' },
    output: {
      matches: 2,
      groups: 0,
      flags: 'gm',
      parts: [{ text: 'one\n\ntwo\n' }, { text: '  ', mark: 'Match 2' }, { text: '\nthree' }],
      text: 'Match 1 (index 4, length 0): ""\nMatch 2 (index 9, length 2): "  "',
      explanation:
        '^    the start of a line\n\\s*  a space, tab or line break, zero or more times\n$    the end of a line\n\nFlags:\ng  find every match, not only the first\nm  ^ and $ also match at the start and end of every line',
    },
  },
  {
    values: { pattern: '[\\[(]\\w+[\\])]|\\(\\?', flags: ['g', 'u'], text: 'a [b] (c) (?' },
    output: {
      matches: 3,
      groups: 0,
      flags: 'gu',
      parts: [
        { text: 'a ' },
        { text: '[b]', mark: 'Match 1' },
        { text: ' ' },
        { text: '(c)', mark: 'Match 2' },
        { text: ' ' },
        { text: '(?', mark: 'Match 3' },
      ],
      text: 'Match 1 (index 2, length 3): "[b]"\nMatch 2 (index 6, length 3): "(c)"\nMatch 3 (index 10, length 2): "(?"',
      explanation:
        '[\\[(]  one of: "[", "("\n\\w+    a letter, digit or underscore, one or more times\n[\\])]  one of: "]", ")"\n|      or\n\\(\\?   the text "(?"\n\nFlags:\ng  find every match, not only the first\nu  Unicode mode: characters outside the basic plane count as one, and \\p{…} works',
    },
  },
  {
    values: { pattern: 'cat', flags: [], text: 'dog' },
    output: {
      matches: 0,
      groups: 0,
      flags: null,
      parts: [{ text: 'dog' }],
      text: 'No match.',
      explanation: 'cat  the text "cat"',
    },
  },
  { values: { pattern: 'cat', text: 'dog' }, includes: { matches: 0, text: 'No match.' } },
  {
    values: { pattern: 'a.c', flags: ['s', 'y'], text: 'a\nc a\nc' },
    includes: { matches: 1, flags: 'sy' },
  },
  { values: { pattern: '.', text: 'x'.repeat(1200) }, includes: { matches: 1200 } },
]

export const invalid = [
  { values: { pattern: '(unclosed', text: 'text' } },
  { values: { pattern: '[a-', text: 'text' } },
  { values: { pattern: '/a/gg', text: 'text' } },
  // Valid, but too large for a browser to run.
  { values: { pattern: 'a'.repeat(300000), text: 'text' } },
  { values: { pattern: '\\p{Nope}', flags: ['u'], text: 'text' } },
]
