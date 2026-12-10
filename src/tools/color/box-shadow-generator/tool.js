// A shadow around a box, or inside it.
import { cssRule, fadedColor, px } from '#lib/color/css.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 240 }

export const fields = [
  {
    id: 'x',
    type: 'number',
    label: 'Offset to the right',
    default: 0,
    min: -200,
    max: 200,
    suffix: 'px',
  },
  { id: 'y', type: 'number', label: 'Offset down', default: 8, min: -200, max: 200, suffix: 'px' },
  { id: 'blur', type: 'number', label: 'Blur', default: 24, min: 0, max: 400, suffix: 'px' },
  { id: 'spread', type: 'number', label: 'Spread', default: -4, min: -200, max: 200, suffix: 'px' },
  { id: 'color', type: 'color', label: 'Shadow color', default: '#000000' },
  { id: 'opacity', type: 'number', label: 'Opacity', default: 25, min: 0, max: 100, suffix: '%' },
  { id: 'inset', type: 'switch', label: 'Inside the box', default: false },
  {
    id: 'box',
    type: 'color',
    label: 'Box color',
    description: 'For the preview only.',
    default: '#ffffff',
  },
  {
    id: 'back',
    type: 'color',
    label: 'Background',
    description: 'For the preview only.',
    default: '#f1f3f5',
  },
]

export function build({ x, y, blur, spread, color, opacity, inset, box, back }) {
  const parts = [
    ...(inset ? ['inset'] : []),
    px(x),
    px(y),
    px(blur),
    // A spread of 0 is what CSS takes when there is none.
    ...(spread === 0 ? [] : [px(spread)]),
    fadedColor(color, 'The shadow color', opacity),
  ]
  return {
    text: cssRule('.box', [['box-shadow', parts.join(' ')]]),
    html: '<div class="box"></div>',
    stage:
      `body { background: ${hexColor(back, 'The background')}; } ` +
      `.box { width: 180px; height: 110px; border-radius: 8px; background: ${hexColor(box, 'The box color')}; }`,
  }
}

export const examples = [
  {
    values: { x: 0, y: 8, blur: 24, spread: -4, color: '#000000', opacity: 25 },
    includes: { text: '.box {\n  box-shadow: 0 8px 24px -4px rgb(0 0 0 / 0.25);\n}' },
  },
  {
    values: { x: 4, y: 4, blur: 0, spread: 0, color: '#1c7ed6', opacity: 100 },
    includes: { text: '.box {\n  box-shadow: 4px 4px 0 #1c7ed6;\n}' },
  },
  {
    values: { x: 0, y: 2, blur: 6, spread: 1, color: '#000', opacity: 12.5, inset: true },
    includes: { text: '.box {\n  box-shadow: inset 0 2px 6px 1px rgb(0 0 0 / 0.125);\n}' },
  },
]

export const invalid = [
  { values: { color: 'black' } },
  { values: { box: '' } },
  { values: { back: 'gray' } },
]
