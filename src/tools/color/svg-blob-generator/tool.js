// A smooth, uneven shape as an SVG image.
import { hexColor, smoothCurves, svgNumber } from '#lib/markup/svg.js'

export const outputLabel = 'SVG code'
export const again = 'New shape'

export const fields = [
  {
    id: 'size',
    type: 'number',
    label: 'Size',
    default: 400,
    min: 50,
    max: 2000,
    integer: true,
    suffix: 'px',
  },
  {
    id: 'points',
    type: 'number',
    label: 'Number of curves',
    default: 6,
    min: 3,
    max: 16,
    integer: true,
  },
  {
    id: 'wobble',
    type: 'number',
    label: 'How uneven the shape is',
    description: '0 is nearly a circle.',
    default: 50,
    min: 0,
    max: 100,
    suffix: '%',
  },
  { id: 'color', type: 'color', label: 'Color', default: '#7048e8' },
]

export function build({ size, points, wobble, color }, random) {
  const fill = hexColor(color, 'The color')
  const middle = size / 2
  // A little room at the edge: a smooth line swings out past its points.
  const reach = size * 0.44
  const corners = Array.from({ length: points }, (_, index) => {
    const angle = (index / points) * 2 * Math.PI - Math.PI / 2
    const radius = reach * (1 - (wobble / 100) * 0.6 * (random.int(1000) / 1000))
    return [middle + radius * Math.cos(angle), middle + radius * Math.sin(angle)]
  })
  const path = `M${corners[0].map(svgNumber).join(' ')} ${smoothCurves(corners, true)} Z`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">` +
    `<path fill="${fill}" d="${path}"/></svg>`
  return { svg, text: svg, size }
}

export const examples = [
  {
    values: { size: 400, points: 6, wobble: 50, color: '#7048e8' },
    seed: 1,
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><path fill="#7048e8" d="M200 28.699 C242.607 32.703 286.328 97.722 307.014 138.215 C327.7 178.708 341.952 234.245 324.116 271.658 C306.28 309.072 239.261 363.913 200 362.694 C160.739 361.476 113.321 305.763 88.55 264.346 C63.779 222.928 32.8 153.466 51.375 114.191 C69.95 74.917 157.393 24.695 200 28.699 Z"/></svg>',
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><path fill="#7048e8" d="M200 28.699 C242.607 32.703 286.328 97.722 307.014 138.215 C327.7 178.708 341.952 234.245 324.116 271.658 C306.28 309.072 239.261 363.913 200 362.694 C160.739 361.476 113.321 305.763 88.55 264.346 C63.779 222.928 32.8 153.466 51.375 114.191 C69.95 74.917 157.393 24.695 200 28.699 Z"/></svg>',
      size: 400,
    },
  },
  {
    values: { size: 100, points: 3, wobble: 0, color: '#f80' },
    seed: 2,
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><path fill="#ff8800" d="M50 6 C62.702 6 94.456 61 88.105 72 C81.754 83 18.246 83 11.895 72 C5.544 61 37.298 6 50 6 Z"/></svg>',
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><path fill="#ff8800" d="M50 6 C62.702 6 94.456 61 88.105 72 C81.754 83 18.246 83 11.895 72 C5.544 61 37.298 6 50 6 Z"/></svg>',
      size: 100,
    },
  },
]

export const invalid = [{ values: { color: 'purple' } }]
