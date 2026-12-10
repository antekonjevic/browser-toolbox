// Boxes in a grid, to see what each setting does.
import { cssRule, px } from '#lib/color/css.js'

export const outputLabel = 'CSS'
export const preview = { height: 320 }

const choices = (...values) => values.map((value) => ({ value, label: value }))
const fitting = ({ columns }) => columns === 'fit'

export const fields = [
  {
    id: 'columns',
    type: 'select',
    label: 'Columns',
    data: [
      { value: 'equal', label: 'A set number, equally wide (1fr)' },
      { value: 'auto', label: 'A set number, as wide as their content (auto)' },
      { value: 'fit', label: 'As many as fit (auto-fit)' },
    ],
    default: 'equal',
  },
  {
    id: 'count',
    type: 'number',
    label: 'Number of columns',
    default: 3,
    min: 1,
    max: 12,
    integer: true,
    show: (values) => !fitting(values),
  },
  {
    id: 'least',
    type: 'number',
    label: 'Narrowest a column may get',
    default: 120,
    min: 1,
    max: 1000,
    suffix: 'px',
    show: fitting,
  },
  {
    id: 'row',
    type: 'number',
    label: 'Row height (0: as high as the content)',
    default: 0,
    min: 0,
    max: 1000,
    suffix: 'px',
  },
  {
    id: 'columnGap',
    type: 'number',
    label: 'Gap between columns',
    default: 8,
    min: 0,
    max: 100,
    suffix: 'px',
  },
  {
    id: 'rowGap',
    type: 'number',
    label: 'Gap between rows',
    default: 8,
    min: 0,
    max: 100,
    suffix: 'px',
  },
  {
    id: 'justify',
    type: 'select',
    label: 'justify-items',
    data: choices('stretch', 'start', 'center', 'end'),
    default: 'stretch',
  },
  {
    id: 'align',
    type: 'select',
    label: 'align-items',
    data: choices('stretch', 'start', 'center', 'end'),
    default: 'stretch',
  },
  {
    id: 'items',
    type: 'number',
    label: 'Number of boxes',
    default: 7,
    min: 1,
    max: 48,
    integer: true,
  },
  { id: 'span', type: 'switch', label: 'The first box spans two columns', default: false },
]

export function build({
  columns,
  count,
  least,
  row,
  columnGap,
  rowGap,
  justify,
  align,
  items,
  span,
}) {
  const tracks = {
    equal: () => `repeat(${count}, 1fr)`,
    auto: () => `repeat(${count}, auto)`,
    fit: () => `repeat(auto-fit, minmax(${px(least)}, 1fr))`,
  }
  const container = cssRule('.container', [
    ['display', 'grid'],
    ['grid-template-columns', tracks[columns]()],
    ...(row === 0 ? [] : [['grid-auto-rows', px(row)]]),
    // One value is both gaps; two are the gap between rows, then between columns.
    ['gap', rowGap === columnGap ? px(rowGap) : `${px(rowGap)} ${px(columnGap)}`],
    ['justify-items', justify],
    ['align-items', align],
  ])
  const boxes = Array.from({ length: items }, (_, index) => `<div>${index + 1}</div>`).join('')
  return {
    text: span
      ? `${container}\n\n${cssRule('.container > :first-child', [['grid-column', 'span 2']])}`
      : container,
    html: `<div class="container">${boxes}</div>`,
    stage:
      'body { place-items: start stretch; overflow: auto; } ' +
      '.container { box-sizing: border-box; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } ' +
      '.container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } ' +
      '.container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; }',
  }
}

export const examples = [
  {
    values: { columns: 'equal', count: 3, columnGap: 8, rowGap: 8, items: 7 },
    output: {
      text: '.container {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 8px;\n  justify-items: stretch;\n  align-items: stretch;\n}',
      html: '<div class="container"><div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div><div>7</div></div>',
      stage:
        'body { place-items: start stretch; overflow: auto; } .container { box-sizing: border-box; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } .container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } .container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; }',
    },
  },
  {
    values: {
      columns: 'fit',
      least: 140,
      row: 64,
      columnGap: 16,
      rowGap: 4,
      justify: 'center',
      align: 'end',
      items: 2,
      span: true,
    },
    output: {
      text: '.container {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  grid-auto-rows: 64px;\n  gap: 4px 16px;\n  justify-items: center;\n  align-items: end;\n}\n\n.container > :first-child {\n  grid-column: span 2;\n}',
      html: '<div class="container"><div>1</div><div>2</div></div>',
      stage:
        'body { place-items: start stretch; overflow: auto; } .container { box-sizing: border-box; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } .container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } .container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; }',
    },
  },
  {
    values: { columns: 'auto', count: 4, columnGap: 0, rowGap: 0, items: 1 },
    output: {
      text: '.container {\n  display: grid;\n  grid-template-columns: repeat(4, auto);\n  gap: 0;\n  justify-items: stretch;\n  align-items: stretch;\n}',
      html: '<div class="container"><div>1</div></div>',
      stage:
        'body { place-items: start stretch; overflow: auto; } .container { box-sizing: border-box; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } .container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } .container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; }',
    },
  },
]
