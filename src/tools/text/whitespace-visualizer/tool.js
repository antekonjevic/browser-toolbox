import { codePointName, invisibleName, isSpecialSpace } from '#lib/text/invisible.js'

export const highlightsLabel = 'Text with its whitespace shown'
export const placeholder =
  'Spaces appear as ·, tabs as → and line breaks as ↵. Whitespace at the end of a line and special characters are highlighted.'

export const fields = [{ id: 'text', type: 'textarea', label: 'Text', default: '', rows: 8 }]

export const outputs = [
  { id: 'spaces', label: 'Spaces' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'lineBreaks', label: 'Line breaks' },
  { id: 'trailing', label: 'Spaces and tabs at line ends' },
  { id: 'special', label: 'Special spaces' },
  { id: 'invisible', label: 'Invisible characters' },
]

const RUN = /[ \t]+|\r\n|\r|\n|[^ \t\r\n]+/g
const TRAILING = 'Whitespace at the end of a line'

export function build({ text }) {
  const counts = { spaces: 0, tabs: 0, lineBreaks: 0, trailing: 0, special: 0, invisible: 0 }
  if (text === '') return counts
  const parts = []
  for (const { 0: run, index } of text.matchAll(RUN)) {
    const [first] = run
    if (first === '\n' || first === '\r') {
      counts.lineBreaks++
      parts.push({ text: '↵\n', soft: true })
    } else if (first === ' ' || first === '\t') {
      const tabs = run.split('\t').length - 1
      counts.tabs += tabs
      counts.spaces += run.length - tabs
      // A tab keeps its width after its arrow, so columns still line up.
      const shown = run.replace(/ /g, '·').replace(/\t/g, '→\t')
      const next = text[index + run.length]
      const trailing = next === undefined || next === '\n' || next === '\r'
      if (trailing) counts.trailing += run.length
      parts.push(trailing ? { text: shown, mark: TRAILING } : { text: shown, soft: true })
    } else {
      let seen = ''
      for (const char of run) {
        const name = invisibleName(char)
        if (!name) {
          seen += char
          continue
        }
        if (seen !== '') parts.push({ text: seen })
        seen = ''
        counts[isSpecialSpace(char) ? 'special' : 'invisible']++
        const code = codePointName(char.codePointAt(0))
        parts.push({ text: `[${code}]`, mark: `${name} (${code})` })
      }
      if (seen !== '') parts.push({ text: seen })
    }
  }
  return { ...counts, parts }
}

export const examples = [
  {
    values: {
      text:
        'if (ok) {  \n\treturn' +
        String.fromCodePoint(0xa0) +
        'true;' +
        String.fromCodePoint(0x200b) +
        ' \t\n}',
    },
    note: 'Code with a tab, spaces at line ends, a no-break space and a zero-width space',
    output: {
      spaces: 5,
      tabs: 2,
      lineBreaks: 2,
      trailing: 4,
      special: 1,
      invisible: 1,
      parts: [
        { text: 'if' },
        { text: '·', soft: true },
        { text: '(ok)' },
        { text: '·', soft: true },
        { text: '{' },
        { text: '··', mark: 'Whitespace at the end of a line' },
        { text: '↵\n', soft: true },
        { text: '→\t', soft: true },
        { text: 'return' },
        { text: '[U+00A0]', mark: 'No-break space (U+00A0)' },
        { text: 'true;' },
        { text: '[U+200B]', mark: 'Zero-width space (U+200B)' },
        { text: '·→\t', mark: 'Whitespace at the end of a line' },
        { text: '↵\n', soft: true },
        { text: '}' },
      ],
    },
  },
  {
    values: { text: 'one two\r\nthree' },
    output: {
      spaces: 1,
      tabs: 0,
      lineBreaks: 1,
      trailing: 0,
      special: 0,
      invisible: 0,
      parts: [
        { text: 'one' },
        { text: '·', soft: true },
        { text: 'two' },
        { text: '↵\n', soft: true },
        { text: 'three' },
      ],
    },
  },
  {
    // Two characters that cannot be seen, one after the other.
    values: { text: String.fromCodePoint(0x200b, 0xfeff) + 'a' },
    includes: { invisible: 2, special: 0 },
  },
  {
    values: { text: '' },
    output: { spaces: 0, tabs: 0, lineBreaks: 0, trailing: 0, special: 0, invisible: 0 },
  },
]
