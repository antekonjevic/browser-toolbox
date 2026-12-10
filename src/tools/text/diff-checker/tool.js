import { compareTexts } from '#lib/text/diff.js'

export const fields = [
  {
    id: 'first',
    type: 'textarea',
    label: 'Original text',
    default: '',
    required: true,
    rows: 8,
    wide: false,
  },
  {
    id: 'second',
    type: 'textarea',
    label: 'Changed text',
    default: '',
    required: true,
    rows: 8,
    wide: false,
  },
  { id: 'ignoreCase', type: 'switch', label: 'Ignore capitals', default: false },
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

export const build = ({ first, second, ...options }) => compareTexts(first, second, options)

const NUMBERED = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`)

export const examples = [
  {
    values: {
      first: 'Shopping list\n\nmilk\nbread\n2 apples\ncoffee',
      second: 'Shopping list\n\nmilk\n3 green apples\ncoffee\ntea',
    },
    note: 'A list with one line removed, one changed and one added',
    output: {
      added: 2,
      removed: 2,
      unchanged: 4,
      summary: '2 lines removed, 2 lines added, 4 lines unchanged.',
      approximate: false,
      rows: [
        { type: 'same', text: 'Shopping list', left: 1, right: 1 },
        { type: 'same', text: '', left: 2, right: 2 },
        { type: 'same', text: 'milk', left: 3, right: 3 },
        { type: 'removed', text: 'bread', left: 4 },
        {
          type: 'removed',
          text: '2 apples',
          left: 5,
          parts: [
            { text: '2', changed: true },
            { text: ' apples', changed: false },
          ],
        },
        {
          type: 'added',
          text: '3 green apples',
          right: 4,
          parts: [
            { text: '3 green', changed: true },
            { text: ' apples', changed: false },
          ],
        },
        { type: 'same', text: 'coffee', left: 6, right: 5 },
        { type: 'added', text: 'tea', right: 6 },
      ],
      text: '  Shopping list\n  \n  milk\n- bread\n- 2 apples\n+ 3 green apples\n  coffee\n+ tea',
    },
  },
  {
    values: {
      first: 'Hello  World \nsame',
      second: 'hello world\nsame',
      ignoreCase: true,
      ignoreSpace: true,
    },
    output: {
      added: 0,
      removed: 0,
      unchanged: 2,
      summary: 'The two texts are the same.',
      approximate: false,
      rows: [
        { type: 'same', text: 'Hello  World ', left: 1, right: 1 },
        { type: 'same', text: 'same', left: 2, right: 2 },
      ],
      text: '',
    },
  },
  {
    values: {
      first: NUMBERED.join('\n'),
      second: NUMBERED.map((line) => (line === 'line 6' ? 'line six' : line)).join('\n'),
      changesOnly: true,
    },
    includes: {
      added: 1,
      removed: 1,
      unchanged: 11,
      summary: '1 line removed, 1 line added, 11 lines unchanged.',
    },
  },
  {
    values: { first: 'one\ntwo', second: 'three\nfour', changesOnly: true },
    includes: { added: 2, removed: 2, unchanged: 0, approximate: false },
  },
]
