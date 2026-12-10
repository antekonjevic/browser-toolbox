// A triangle without an image: by the border trick, or cut out with clip-path.
import { cssRule, px } from '#lib/color/css.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 220 }

// For each way a triangle points: the border that is the triangle, the two
// borders beside it that stay empty (only one for a triangle in a corner),
// and the corners of the same shape for clip-path.
const WAYS = {
  up: { solid: 'bottom', clear: ['left', 'right'], corners: '50% 0, 100% 100%, 0 100%' },
  right: { solid: 'left', clear: ['top', 'bottom'], corners: '0 0, 100% 50%, 0 100%' },
  down: { solid: 'top', clear: ['left', 'right'], corners: '0 0, 100% 0, 50% 100%' },
  left: { solid: 'right', clear: ['top', 'bottom'], corners: '100% 0, 100% 100%, 0 50%' },
  'top-left': { solid: 'top', clear: ['right'], corners: '0 0, 100% 0, 0 100%' },
  'top-right': { solid: 'top', clear: ['left'], corners: '0 0, 100% 0, 100% 100%' },
  'bottom-right': { solid: 'bottom', clear: ['left'], corners: '100% 0, 100% 100%, 0 100%' },
  'bottom-left': { solid: 'bottom', clear: ['right'], corners: '0 0, 100% 100%, 0 100%' },
}

export const fields = [
  {
    id: 'way',
    type: 'select',
    label: 'Points',
    data: [
      { value: 'up', label: 'Up' },
      { value: 'right', label: 'To the right' },
      { value: 'down', label: 'Down' },
      { value: 'left', label: 'To the left' },
      { value: 'top-left', label: 'Into the top left corner' },
      { value: 'top-right', label: 'Into the top right corner' },
      { value: 'bottom-right', label: 'Into the bottom right corner' },
      { value: 'bottom-left', label: 'Into the bottom left corner' },
    ],
    default: 'up',
  },
  {
    id: 'method',
    type: 'segmented',
    label: 'Made with',
    data: [
      { value: 'borders', label: 'Borders' },
      { value: 'clip', label: 'clip-path' },
    ],
    default: 'borders',
  },
  { id: 'width', type: 'number', label: 'Width', default: 120, min: 1, max: 1000, suffix: 'px' },
  { id: 'height', type: 'number', label: 'Height', default: 80, min: 1, max: 1000, suffix: 'px' },
  { id: 'color', type: 'color', label: 'Color', default: '#1c7ed6' },
]

export function build({ way, method, width, height, color }) {
  const fill = hexColor(color, 'The color')
  const { solid, clear, corners } = WAYS[way]
  // A border that runs along the top or bottom is as thick as the triangle is high.
  const size = (side) => (side === 'top' || side === 'bottom' ? height : width)
  const declarations =
    method === 'clip'
      ? [
          ['width', px(width)],
          ['height', px(height)],
          ['background', fill],
          ['clip-path', `polygon(${corners})`],
        ]
      : [
          ['width', '0'],
          ['height', '0'],
          ...clear.map((side) => [
            `border-${side}`,
            `${px(size(side) / clear.length)} solid transparent`,
          ]),
          [`border-${solid}`, `${px(size(solid))} solid ${fill}`],
        ]
  return { text: cssRule('.triangle', declarations), html: '<div class="triangle"></div>' }
}

export const examples = [
  {
    values: { way: 'up', method: 'borders', width: 120, height: 80, color: '#1c7ed6' },
    includes: {
      text: '.triangle {\n  width: 0;\n  height: 0;\n  border-left: 60px solid transparent;\n  border-right: 60px solid transparent;\n  border-bottom: 80px solid #1c7ed6;\n}',
    },
  },
  {
    values: { way: 'right', method: 'borders', width: 60, height: 90, color: '#f08c00' },
    includes: {
      text: '.triangle {\n  width: 0;\n  height: 0;\n  border-top: 45px solid transparent;\n  border-bottom: 45px solid transparent;\n  border-left: 60px solid #f08c00;\n}',
    },
  },
  {
    values: { way: 'top-left', method: 'borders', width: 100, height: 100, color: '#000' },
    includes: {
      text: '.triangle {\n  width: 0;\n  height: 0;\n  border-right: 100px solid transparent;\n  border-top: 100px solid #000000;\n}',
    },
  },
  {
    values: { way: 'bottom-right', method: 'borders', width: 75, height: 50 },
    includes: {
      text: '.triangle {\n  width: 0;\n  height: 0;\n  border-left: 75px solid transparent;\n  border-bottom: 50px solid #1c7ed6;\n}',
    },
  },
  {
    values: { way: 'down', method: 'clip', width: 24, height: 12 },
    includes: {
      text: '.triangle {\n  width: 24px;\n  height: 12px;\n  background: #1c7ed6;\n  clip-path: polygon(0 0, 100% 0, 50% 100%);\n}',
    },
  },
  {
    values: { way: 'left', method: 'clip' },
    includes: {
      text: '.triangle {\n  width: 120px;\n  height: 80px;\n  background: #1c7ed6;\n  clip-path: polygon(100% 0, 100% 100%, 0 50%);\n}',
    },
  },
]

export const invalid = [{ values: { color: 'blue' } }]
