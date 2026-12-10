// A repeating background drawn with gradients.
import { cssNumber, cssRule, px } from '#lib/color/css.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 220 }

export const fields = [
  {
    id: 'pattern',
    type: 'select',
    label: 'Pattern',
    data: [
      { value: 'stripes', label: 'Stripes' },
      { value: 'checks', label: 'Checks' },
      { value: 'dots', label: 'Dots' },
      { value: 'grid', label: 'Grid lines' },
      { value: 'triangles', label: 'Triangles' },
    ],
    default: 'stripes',
  },
  { id: 'first', type: 'color', label: 'Color of the pattern', default: '#1c7ed6' },
  { id: 'second', type: 'color', label: 'Color behind it', default: '#e7f5ff' },
  {
    id: 'size',
    type: 'number',
    label: 'Size of one repeat',
    default: 24,
    min: 2,
    max: 400,
    suffix: 'px',
  },
  {
    id: 'angle',
    type: 'number',
    label: 'Angle of the stripes',
    default: 45,
    min: 0,
    max: 360,
    suffix: '°',
    show: ({ pattern }) => pattern === 'stripes',
  },
  {
    id: 'weight',
    type: 'number',
    label: 'Thickness of dots and lines',
    default: 20,
    min: 1,
    max: 100,
    suffix: '%',
    show: ({ pattern }) => pattern === 'dots' || pattern === 'grid',
  },
]

export function build({ pattern, first, second, size, angle, weight }) {
  const [ink, paper] = [
    hexColor(first, 'The color of the pattern'),
    hexColor(second, 'The color behind it'),
  ]
  const tile = `${px(size)} ${px(size)}`
  const half = px(size / 2)
  // A line is at least a pixel thick.
  const line = px(Math.max(1, Math.round((size * weight) / 200)))
  const patterns = {
    stripes: () => [
      [
        'background',
        `repeating-linear-gradient(${cssNumber(angle)}deg, ${ink} 0 ${half}, ${paper} ${half} ${px(size)})`,
      ],
    ],
    checks: () => [
      ['background', `repeating-conic-gradient(${ink} 0 25%, ${paper} 0 50%) 0 0 / ${tile}`],
    ],
    dots: () => [
      ['background-color', paper],
      [
        'background-image',
        `radial-gradient(${ink} ${cssNumber(weight * 0.7)}%, transparent ${cssNumber(weight * 0.7 + 2)}%)`,
      ],
      ['background-size', tile],
    ],
    grid: () => [
      ['background-color', paper],
      [
        'background-image',
        `linear-gradient(${ink} ${line}, transparent ${line}), linear-gradient(90deg, ${ink} ${line}, transparent ${line})`,
      ],
      ['background-size', tile],
    ],
    // Half as high as it is wide, a repeat is one triangle with half of the next on each side.
    triangles: () => [
      [
        'background',
        `conic-gradient(from 135deg at 50% 0, ${ink} 90deg, ${paper} 0) 0 0 / ${px(size)} ${half}`,
      ],
    ],
  }
  return {
    text: cssRule('.pattern', patterns[pattern]()),
    html: '<div class="pattern"></div>',
    stage: '.pattern { width: 100%; height: 100%; border-radius: 8px; }',
  }
}

export const examples = [
  {
    values: { pattern: 'stripes', first: '#1c7ed6', second: '#e7f5ff', size: 24, angle: 45 },
    includes: {
      text: '.pattern {\n  background: repeating-linear-gradient(45deg, #1c7ed6 0 12px, #e7f5ff 12px 24px);\n}',
    },
  },
  {
    values: { pattern: 'checks', first: '#212529', second: '#fff', size: 40 },
    includes: {
      text: '.pattern {\n  background: repeating-conic-gradient(#212529 0 25%, #ffffff 0 50%) 0 0 / 40px 40px;\n}',
    },
  },
  {
    values: { pattern: 'dots', first: '#e64980', second: '#fff0f6', size: 20, weight: 30 },
    includes: {
      text: '.pattern {\n  background-color: #fff0f6;\n  background-image: radial-gradient(#e64980 21%, transparent 23%);\n  background-size: 20px 20px;\n}',
    },
  },
  {
    values: { pattern: 'grid', first: '#adb5bd', second: '#f8f9fa', size: 32, weight: 5 },
    includes: {
      text: '.pattern {\n  background-color: #f8f9fa;\n  background-image: linear-gradient(#adb5bd 1px, transparent 1px), linear-gradient(90deg, #adb5bd 1px, transparent 1px);\n  background-size: 32px 32px;\n}',
    },
  },
  {
    values: { pattern: 'grid', size: 5, weight: 1 },
    includes: {
      text: '.pattern {\n  background-color: #e7f5ff;\n  background-image: linear-gradient(#1c7ed6 1px, transparent 1px), linear-gradient(90deg, #1c7ed6 1px, transparent 1px);\n  background-size: 5px 5px;\n}',
    },
  },
  {
    values: { pattern: 'triangles', first: '#f08c00', second: '#fff9db', size: 30 },
    includes: {
      text: '.pattern {\n  background: conic-gradient(from 135deg at 50% 0, #f08c00 90deg, #fff9db 0) 0 0 / 30px 15px;\n}',
    },
  },
  {
    values: { pattern: 'stripes', size: 9, angle: 90 },
    includes: {
      text: '.pattern {\n  background: repeating-linear-gradient(90deg, #1c7ed6 0 4.5px, #e7f5ff 4.5px 9px);\n}',
    },
  },
]

export const invalid = [{ values: { first: 'blue' } }, { values: { second: '' } }]
