// Boxes in a flex container, to see what each setting does.
import { cssRule, px } from '#lib/color/css.js'

export const outputLabel = 'CSS'
export const preview = { height: 320 }

const choices = (...values) => values.map((value) => ({ value, label: value }))

export const fields = [
  {
    id: 'direction',
    type: 'select',
    label: 'flex-direction',
    data: choices('row', 'row-reverse', 'column', 'column-reverse'),
    default: 'row',
  },
  {
    id: 'wrap',
    type: 'select',
    label: 'flex-wrap',
    data: choices('nowrap', 'wrap', 'wrap-reverse'),
    default: 'wrap',
  },
  {
    id: 'justify',
    type: 'select',
    label: 'justify-content',
    data: choices(
      'flex-start',
      'center',
      'flex-end',
      'space-between',
      'space-around',
      'space-evenly',
    ),
    default: 'flex-start',
  },
  {
    id: 'align',
    type: 'select',
    label: 'align-items',
    data: choices('stretch', 'flex-start', 'center', 'flex-end', 'baseline'),
    default: 'stretch',
  },
  {
    id: 'content',
    type: 'select',
    label: 'align-content',
    data: choices(
      'normal',
      'flex-start',
      'center',
      'flex-end',
      'space-between',
      'space-around',
      'stretch',
    ),
    default: 'normal',
    show: ({ wrap }) => wrap !== 'nowrap',
  },
  { id: 'gap', type: 'number', label: 'gap', default: 8, min: 0, max: 100, suffix: 'px' },
  {
    id: 'items',
    type: 'number',
    label: 'Number of boxes',
    default: 5,
    min: 1,
    max: 20,
    integer: true,
  },
  {
    id: 'grow',
    type: 'switch',
    label: 'Boxes grow to fill the space (flex-grow: 1)',
    default: false,
  },
]

export function build({ direction, wrap, justify, align, content, gap, items, grow }) {
  const container = cssRule('.container', [
    ['display', 'flex'],
    ['flex-direction', direction],
    ['flex-wrap', wrap],
    ['justify-content', justify],
    ['align-items', align],
    // Lines are only there to be aligned when the boxes may wrap.
    ...(wrap === 'nowrap' ? [] : [['align-content', content]]),
    ['gap', px(gap)],
  ])
  const boxes = Array.from({ length: items }, (_, index) => `<div>${index + 1}</div>`).join('')
  return {
    text: grow ? `${container}\n\n${cssRule('.container > *', [['flex-grow', '1']])}` : container,
    html: `<div class="container">${boxes}</div>`,
    // The boxes differ in size, so that aligning them shows.
    stage:
      '.container { box-sizing: border-box; width: 100%; height: 100%; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } ' +
      '.container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } ' +
      '.container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; } ' +
      '.container > div:nth-child(3n) { padding: 12px 32px; }',
  }
}

export const examples = [
  {
    values: {
      direction: 'row',
      wrap: 'wrap',
      justify: 'flex-start',
      align: 'stretch',
      gap: 8,
      items: 5,
    },
    output: {
      text: '.container {\n  display: flex;\n  flex-direction: row;\n  flex-wrap: wrap;\n  justify-content: flex-start;\n  align-items: stretch;\n  align-content: normal;\n  gap: 8px;\n}',
      html: '<div class="container"><div>1</div><div>2</div><div>3</div><div>4</div><div>5</div></div>',
      stage:
        '.container { box-sizing: border-box; width: 100%; height: 100%; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } .container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } .container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; } .container > div:nth-child(3n) { padding: 12px 32px; }',
    },
  },
  {
    values: {
      direction: 'column',
      wrap: 'nowrap',
      justify: 'space-between',
      align: 'center',
      content: 'center',
      gap: 0,
      items: 2,
      grow: true,
    },
    output: {
      text: '.container {\n  display: flex;\n  flex-direction: column;\n  flex-wrap: nowrap;\n  justify-content: space-between;\n  align-items: center;\n  gap: 0;\n}\n\n.container > * {\n  flex-grow: 1;\n}',
      html: '<div class="container"><div>1</div><div>2</div></div>',
      stage:
        '.container { box-sizing: border-box; width: 100%; height: 100%; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } .container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } .container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; } .container > div:nth-child(3n) { padding: 12px 32px; }',
    },
  },
  {
    values: {
      direction: 'row-reverse',
      wrap: 'wrap-reverse',
      justify: 'space-evenly',
      align: 'baseline',
      content: 'space-around',
      gap: 12.5,
      items: 1,
    },
    output: {
      text: '.container {\n  display: flex;\n  flex-direction: row-reverse;\n  flex-wrap: wrap-reverse;\n  justify-content: space-evenly;\n  align-items: baseline;\n  align-content: space-around;\n  gap: 12.5px;\n}',
      html: '<div class="container"><div>1</div></div>',
      stage:
        '.container { box-sizing: border-box; width: 100%; height: 100%; padding: 8px; border: 2px dashed #adb5bd; border-radius: 8px; } .container > div { padding: 8px 16px; border-radius: 6px; background: #1c7ed6; color: #fff; font-weight: 600; } .container > div:nth-child(3n + 2) { padding: 20px 24px; font-size: 22px; } .container > div:nth-child(3n) { padding: 12px 32px; }',
    },
  },
]
