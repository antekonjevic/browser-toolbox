// A shape to cut an element to.
import { cssNumber, cssRule, px } from '#lib/color/css.js'

export const outputLabel = 'CSS'
export const preview = { height: 240 }

// Shapes with corners that stay where they are, in percent of the box.
const FIXED = {
  trapezoid: [
    [20, 0],
    [80, 0],
    [100, 100],
    [0, 100],
  ],
  parallelogram: [
    [25, 0],
    [100, 0],
    [75, 100],
    [0, 100],
  ],
  'arrow-right': [
    [0, 20],
    [60, 20],
    [60, 0],
    [100, 50],
    [60, 100],
    [60, 80],
    [0, 80],
  ],
  'arrow-left': [
    [40, 0],
    [40, 20],
    [100, 20],
    [100, 80],
    [40, 80],
    [40, 100],
    [0, 50],
  ],
  chevron: [
    [75, 0],
    [100, 50],
    [75, 100],
    [0, 100],
    [25, 50],
    [0, 0],
  ],
  cross: [
    [35, 0],
    [65, 0],
    [65, 35],
    [100, 35],
    [100, 65],
    [65, 65],
    [65, 100],
    [35, 100],
    [35, 65],
    [0, 65],
    [0, 35],
    [35, 35],
  ],
  bubble: [
    [0, 0],
    [100, 0],
    [100, 75],
    [75, 75],
    [75, 100],
    [50, 75],
    [0, 75],
  ],
}

const shown =
  (...shapes) =>
  ({ shape }) =>
    shapes.includes(shape)

export const fields = [
  {
    id: 'shape',
    type: 'select',
    label: 'Shape',
    data: [
      { value: 'polygon', label: 'Polygon with equal sides' },
      { value: 'star', label: 'Star' },
      { value: 'trapezoid', label: 'Trapezoid' },
      { value: 'parallelogram', label: 'Parallelogram' },
      { value: 'arrow-right', label: 'Arrow to the right' },
      { value: 'arrow-left', label: 'Arrow to the left' },
      { value: 'chevron', label: 'Chevron' },
      { value: 'cross', label: 'Cross' },
      { value: 'bubble', label: 'Speech bubble' },
      { value: 'circle', label: 'Circle' },
      { value: 'ellipse', label: 'Ellipse' },
      { value: 'inset', label: 'Inset box' },
    ],
    default: 'polygon',
  },
  {
    id: 'sides',
    type: 'number',
    label: 'Number of sides',
    default: 6,
    min: 3,
    max: 20,
    integer: true,
    show: shown('polygon'),
  },
  {
    id: 'points',
    type: 'number',
    label: 'Number of points',
    default: 5,
    min: 3,
    max: 20,
    integer: true,
    show: shown('star'),
  },
  {
    id: 'inner',
    type: 'number',
    label: 'How deep the star is cut',
    default: 60,
    min: 1,
    max: 99,
    suffix: '%',
    show: shown('star'),
  },
  {
    id: 'radius',
    type: 'number',
    label: 'Radius',
    default: 50,
    min: 1,
    max: 100,
    suffix: '%',
    show: shown('circle'),
  },
  {
    id: 'across',
    type: 'number',
    label: 'Radius across',
    default: 50,
    min: 1,
    max: 100,
    suffix: '%',
    show: shown('ellipse'),
  },
  {
    id: 'down',
    type: 'number',
    label: 'Radius down',
    default: 30,
    min: 1,
    max: 100,
    suffix: '%',
    show: shown('ellipse'),
  },
  {
    id: 'inset',
    type: 'number',
    label: 'Cut from each side',
    default: 10,
    min: 0,
    max: 49,
    suffix: '%',
    show: shown('inset'),
  },
  {
    id: 'round',
    type: 'number',
    label: 'Corner radius',
    default: 16,
    min: 0,
    max: 500,
    suffix: 'px',
    show: shown('inset'),
  },
]

/** Points on a circle around the middle of the box, the first at the top. */
function around(count, radiusOf) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * 2 * Math.PI - Math.PI / 2
    return [50 + radiusOf(index) * Math.cos(angle), 50 + radiusOf(index) * Math.sin(angle)]
  })
}

const percent = (value) => `${cssNumber(value)}%`
const polygon = (corners) =>
  `polygon(${corners.map(([x, y]) => `${percent(x)} ${percent(y)}`).join(', ')})`

export function build({ shape, sides, points, inner, radius, across, down, inset, round }) {
  const shapes = {
    polygon: () => polygon(around(sides, () => 50)),
    // A star goes out to a point and in to a notch, turn by turn.
    star: () => polygon(around(points * 2, (index) => (index % 2 === 0 ? 50 : 50 - inner / 2))),
    circle: () => `circle(${percent(radius)} at 50% 50%)`,
    ellipse: () => `ellipse(${percent(across)} ${percent(down)} at 50% 50%)`,
    inset: () => `inset(${percent(inset)}${round === 0 ? '' : ` round ${px(round)}`})`,
  }
  const value = shape in FIXED ? polygon(FIXED[shape]) : shapes[shape]()
  return {
    text: cssRule('.clipped', [['clip-path', value]]),
    html: '<div class="clipped"></div>',
    stage:
      '.clipped { width: 200px; height: 200px; background: linear-gradient(135deg, #1c7ed6, #7048e8); }',
  }
}

export const examples = [
  {
    values: { shape: 'polygon', sides: 6 },
    includes: {
      text: '.clipped {\n  clip-path: polygon(50% 0%, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%);\n}',
    },
  },
  {
    values: { shape: 'polygon', sides: 3 },
    includes: { text: '.clipped {\n  clip-path: polygon(50% 0%, 93.3% 75%, 6.7% 75%);\n}' },
  },
  {
    values: { shape: 'star', points: 5, inner: 60 },
    includes: {
      text: '.clipped {\n  clip-path: polygon(50% 0%, 61.76% 33.82%, 97.55% 34.55%, 69.02% 56.18%, 79.39% 90.45%, 50% 70%, 20.61% 90.45%, 30.98% 56.18%, 2.45% 34.55%, 38.24% 33.82%);\n}',
    },
  },
  {
    values: { shape: 'arrow-right' },
    includes: {
      text: '.clipped {\n  clip-path: polygon(0% 20%, 60% 20%, 60% 0%, 100% 50%, 60% 100%, 60% 80%, 0% 80%);\n}',
    },
  },
  {
    values: { shape: 'circle', radius: 40 },
    includes: { text: '.clipped {\n  clip-path: circle(40% at 50% 50%);\n}' },
  },
  {
    values: { shape: 'ellipse', across: 50, down: 30 },
    includes: { text: '.clipped {\n  clip-path: ellipse(50% 30% at 50% 50%);\n}' },
  },
  {
    values: { shape: 'inset', inset: 10, round: 16 },
    includes: { text: '.clipped {\n  clip-path: inset(10% round 16px);\n}' },
  },
  {
    values: { shape: 'inset', inset: 5.5, round: 0 },
    includes: { text: '.clipped {\n  clip-path: inset(5.5%);\n}' },
  },
  {
    values: { shape: 'bubble' },
    includes: {
      text: '.clipped {\n  clip-path: polygon(0% 0%, 100% 0%, 100% 75%, 75% 75%, 75% 100%, 50% 75%, 0% 75%);\n}',
    },
  },
]
