// Every pair of a list of colors, measured the way WCAG 2 does.
import { readColorList, writeHex } from '#lib/color/color.js'
import { NEEDS, contrastRatio, ratioText, textLevel } from '#lib/color/contrast.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'As a Markdown table'

export const fields = [
  {
    id: 'colors',
    type: 'textarea',
    label: 'Colors, one on each line',
    description: 'A name may follow a color: #1c7ed6 Blue. Up to 12 colors.',
    default: '#ffffff White\n#f1f3f5 Light gray\n#1c7ed6 Blue\n#495057 Dark gray\n#212529 Black',
    rows: 5,
    required: true,
  },
]

export const outputs = [
  { id: 'pass', label: 'Pairs for any text (AA)' },
  { id: 'large', label: 'Pairs for large text only' },
  { id: 'fail', label: 'Pairs that fail' },
]

const MOST = 12

export function build({ colors }) {
  const list = readColorList(colors, MOST)
  const faint = list.find(({ color }) => color.alpha < 1)
  if (faint) {
    throw new ToolError(
      `The colors must be solid: ${faint.name} is see-through, and what shows through it is part of the contrast.`,
    )
  }
  // rows[text][background]; a color on itself is left out.
  const rows = list.map((text, row) =>
    list.map((background, column) => {
      if (row === column) return null
      const ratio = contrastRatio(text.color, background.color)
      return { ratio: ratioText(ratio), level: textLevel(ratio), value: ratio }
    }),
  )
  // Each pair is in the grid twice, as text on background and the other way round.
  const pairs = rows.flatMap((cells, row) => cells.slice(row + 1))
  const names = list.map(({ name }) => name.replaceAll('|', '\\|'))
  const table = [
    ['Text \\ Background', ...names],
    ['---', ...names.map(() => '---')],
    ...rows.map((cells, row) => [
      names[row],
      ...cells.map((cell) => (cell ? `${cell.ratio} ${cell.level}` : '')),
    ]),
  ]
  return {
    pass: pairs.filter(({ value }) => value >= NEEDS.aa).length,
    large: pairs.filter(({ value }) => value >= NEEDS.aaLarge && value < NEEDS.aa).length,
    fail: pairs.filter(({ value }) => value < NEEDS.aaLarge).length,
    list: list.map(({ color, name }) => ({ color: writeHex(color), name })),
    rows: rows.map((cells) =>
      cells.map((cell) => cell && { ratio: cell.ratio, level: cell.level }),
    ),
    text: table.map((cells) => `| ${cells.join(' | ')} |`).join('\n'),
  }
}

export const examples = [
  {
    values: {
      colors: '#ffffff White\n#f1f3f5 Light gray\n#1c7ed6 Blue\n#495057 Dark gray\n#212529 Black',
    },
    includes: {
      pass: 4,
      large: 3,
      fail: 3,
      text: '| Text \\ Background | White | Light gray | Blue | Dark gray | Black |\n| --- | --- | --- | --- | --- | --- |\n| White |  | 1.11:1 Fail | 4.19:1 AA large | 8.17:1 AAA | 15.42:1 AAA |\n| Light gray | 1.11:1 Fail |  | 3.77:1 AA large | 7.35:1 AAA | 13.86:1 AAA |\n| Blue | 4.19:1 AA large | 3.77:1 AA large |  | 1.94:1 Fail | 3.67:1 AA large |\n| Dark gray | 8.17:1 AAA | 7.35:1 AAA | 1.94:1 Fail |  | 1.88:1 Fail |\n| Black | 15.42:1 AAA | 13.86:1 AAA | 3.67:1 AA large | 1.88:1 Fail |  |',
    },
  },
  {
    values: { colors: '#000\n\nrgb(255, 255, 255)   Paper | white\nhsl(0, 100%, 50%): Red' },
    output: {
      pass: 2,
      large: 1,
      fail: 0,
      list: [
        { color: '#000000', name: '#000000' },
        { color: '#ffffff', name: 'Paper | white' },
        { color: '#ff0000', name: 'Red' },
      ],
      rows: [
        [null, { ratio: '21.00:1', level: 'AAA' }, { ratio: '5.25:1', level: 'AA' }],
        [{ ratio: '21.00:1', level: 'AAA' }, null, { ratio: '3.99:1', level: 'AA large' }],
        [{ ratio: '5.25:1', level: 'AA' }, { ratio: '3.99:1', level: 'AA large' }, null],
      ],
      text: '| Text \\ Background | #000000 | Paper \\| white | Red |\n| --- | --- | --- | --- |\n| #000000 |  | 21.00:1 AAA | 5.25:1 AA |\n| Paper \\| white | 21.00:1 AAA |  | 3.99:1 AA large |\n| Red | 5.25:1 AA | 3.99:1 AA large |  |',
    },
  },
  {
    values: { colors: 'oklch(70% 0.15 150)' },
    output: {
      pass: 0,
      large: 0,
      fail: 0,
      list: [{ color: '#4cb86a', name: '#4cb86a' }],
      rows: [[null]],
      text: '| Text \\ Background | #4cb86a |\n| --- | --- |\n| #4cb86a |  |',
    },
  },
]

export const invalid = [
  { values: { colors: '#fff\nblue' } },
  { values: { colors: '#fff\n#00000080 Shadow' } },
  { values: { colors: Array.from({ length: 13 }, (_, n) => `#${n.toString(16)}00`).join('\n') } },
  { values: { colors: '\n \n' } },
]
