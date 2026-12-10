// A wavy edge between two sections of a page, as an SVG image.
import { hexColor, smoothCurves, svgNumber } from '#lib/markup/svg.js'

export const outputLabel = 'SVG code'
export const again = 'New waves'

export const fields = [
  {
    id: 'width',
    type: 'number',
    label: 'Width',
    default: 1440,
    min: 100,
    max: 4000,
    integer: true,
    suffix: 'px',
  },
  {
    id: 'height',
    type: 'number',
    label: 'Height',
    default: 240,
    min: 20,
    max: 2000,
    integer: true,
    suffix: 'px',
  },
  {
    id: 'waves',
    type: 'number',
    label: 'Number of waves',
    default: 3,
    min: 1,
    max: 12,
    integer: true,
  },
  {
    id: 'depth',
    type: 'number',
    label: 'How high the waves are',
    default: 60,
    min: 5,
    max: 100,
    suffix: '%',
  },
  { id: 'color', type: 'color', label: 'Color', default: '#1c7ed6' },
  {
    id: 'side',
    type: 'segmented',
    label: 'Filled',
    data: [
      { value: 'below', label: 'Below the waves' },
      { value: 'above', label: 'Above the waves' },
    ],
    default: 'below',
  },
]

export function build({ width, height, waves, depth, color, side }, random) {
  const fill = hexColor(color, 'The color')
  // The waves take up a band of the image, at the edge that is not filled.
  const band = (height * depth) / 100
  const top = side === 'below' ? 0 : height - band
  // A crest and a trough for each wave, each a little off at random.
  const points = Array.from({ length: waves * 2 + 1 }, (_, index) => {
    const off = (random.int(1000) / 1000) * 0.35 * band
    const y = index % 2 === 0 ? top + 0.1 * band + off : top + 0.9 * band - off
    return [(index / (waves * 2)) * width, y]
  })
  const edge = side === 'below' ? height : 0
  const path =
    `M0 ${svgNumber(points[0][1])} ${smoothCurves(points)} ` + `L${width} ${edge} L0 ${edge} Z`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="none">` +
    `<path fill="${fill}" d="${path}"/></svg>`
  return { svg, text: svg, width, height }
}

export const examples = [
  {
    values: { width: 1440, height: 240, waves: 3, depth: 60, color: '#1c7ed6', side: 'below' },
    seed: 1,
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 240" width="1440" height="240" preserveAspectRatio="none"><path fill="#1c7ed6" d="M0 18.886 C40 28.997 160 75.101 240 79.553 C320 84.005 400 39.373 480 45.598 C560 51.822 640 114.572 720 116.899 C800 119.226 880 58.139 960 59.558 C1040 60.978 1120 130.541 1200 125.417 C1280 120.293 1400 44.915 1440 28.814 L1440 240 L0 240 Z"/></svg>',
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 240" width="1440" height="240" preserveAspectRatio="none"><path fill="#1c7ed6" d="M0 18.886 C40 28.997 160 75.101 240 79.553 C320 84.005 400 39.373 480 45.598 C560 51.822 640 114.572 720 116.899 C800 119.226 880 58.139 960 59.558 C1040 60.978 1120 130.541 1200 125.417 C1280 120.293 1400 44.915 1440 28.814 L1440 240 L0 240 Z"/></svg>',
      width: 1440,
      height: 240,
    },
  },
  {
    values: { width: 600, height: 100, waves: 1, depth: 100, color: '#000', side: 'above' },
    seed: 2,
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 100" width="600" height="100" preserveAspectRatio="none"><path fill="#000000" d="M0 13.78 C50 25.538 200 81.81 300 84.33 C400 86.85 550 38.138 600 28.9 L600 0 L0 0 Z"/></svg>',
      text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 100" width="600" height="100" preserveAspectRatio="none"><path fill="#000000" d="M0 13.78 C50 25.538 200 81.81 300 84.33 C400 86.85 550 38.138 600 28.9 L600 0 L0 0 Z"/></svg>',
      width: 600,
      height: 100,
    },
  },
]

export const invalid = [{ values: { color: 'blue' } }]
