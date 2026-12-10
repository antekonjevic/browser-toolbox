// The ratio of a width to a height, and another size with the same ratio.
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'width', type: 'number', label: 'Width', default: 1920 },
  { id: 'height', type: 'number', label: 'Height', default: 1080 },
  {
    id: 'by',
    type: 'segmented',
    label: 'Resize by',
    data: [
      { value: 'width', label: 'Width' },
      { value: 'height', label: 'Height' },
    ],
    default: 'width',
  },
  {
    id: 'toWidth',
    type: 'number',
    label: 'New width',
    default: 1280,
    show: (values) => values.by === 'width',
  },
  {
    id: 'toHeight',
    type: 'number',
    label: 'New height',
    default: 720,
    show: (values) => values.by === 'height',
  },
]

export const outputs = [
  { id: 'ratio', label: 'Aspect ratio' },
  { id: 'decimal', label: 'As a number', decimals: 4 },
  { id: 'nearest', label: 'Closest common ratio' },
  { id: 'newWidth', label: 'Resized width', decimals: 2 },
  { id: 'newHeight', label: 'Resized height', decimals: 2 },
]

// Screens, photographs, film and paper, landscape; portrait is the same list turned.
const COMMON = [
  [1, 1],
  [5, 4],
  [4, 3],
  [7, 5],
  [3, 2],
  [16, 10],
  [16, 9],
  [1.85, 1],
  [2, 1],
  [21, 9],
  [2.39, 1],
  [32, 9],
]

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))

/** 1920 and 1080 → "16:9". Thousandths count, so 2.39 and 1 are 239:100. */
function ratioText(width, height) {
  const [w, h] = [width, height].map((side) => Math.round(side * 1000))
  const shared = gcd(w, h)
  return `${w / shared}:${h / shared}`
}

/** The common ratio nearest to this one, measured as a proportion so that turning the shape gives the same answer. */
function nearestCommon(width, height) {
  const tall = height > width
  const ratio = tall ? height / width : width / height
  const distance = ([w, h]) => Math.abs(Math.log(w / h / ratio))
  const [w, h] = COMMON.reduce((best, one) => (distance(one) < distance(best) ? one : best))
  return tall ? `${h}:${w}` : `${w}:${h}`
}

export function calculate({ width, height, by, toWidth, toHeight }) {
  if (width <= 0 || height <= 0) throw new ToolError('Enter a width and a height above 0.')
  // Below a thousandth, a side has no place in the ratio.
  if (Math.min(width, height) < 0.001 || Math.max(width, height) > 1e12) {
    throw new ToolError('Enter sizes from 0.001 to 1,000,000,000,000.')
  }
  const newWidth = by === 'width' ? toWidth : (toHeight * width) / height
  const newHeight = by === 'height' ? toHeight : (toWidth * height) / width
  return {
    ratio: ratioText(width, height),
    decimal: width / height,
    nearest: nearestCommon(width, height),
    newWidth,
    newHeight,
  }
}

export const examples = [
  {
    values: { width: 1920, height: 1080, by: 'width', toWidth: 1280 },
    results: {
      ratio: '16:9',
      decimal: 1.7777777777777777,
      nearest: '16:9',
      newWidth: 1280,
      newHeight: 720,
    },
  },
  {
    values: { width: 1366, height: 768, by: 'height', toHeight: 1080 },
    results: {
      ratio: '683:384',
      decimal: 1.7786458333333333,
      nearest: '16:9',
      newWidth: 1920.9375,
      newHeight: 1080,
    },
  },
  {
    values: { width: 1080, height: 1350, by: 'width', toWidth: 540 },
    results: { ratio: '4:5', decimal: 0.8, nearest: '4:5', newWidth: 540, newHeight: 675 },
  },
  {
    values: { width: 6000, height: 4000, by: 'height', toHeight: 1000 },
    results: { ratio: '3:2', decimal: 1.5, nearest: '3:2', newWidth: 1500, newHeight: 1000 },
  },
  {
    values: { width: 2.39, height: 1, toWidth: 1920 },
    results: {
      ratio: '239:100',
      decimal: 2.39,
      nearest: '2.39:1',
      newWidth: 1920,
      newHeight: 803.347280334728,
    },
  },
  {
    values: { width: 3440, height: 1440, toWidth: 2560 },
    results: {
      ratio: '43:18',
      decimal: 2.388888888888889,
      nearest: '2.39:1',
      newWidth: 2560,
      newHeight: 1071.6279069767443,
    },
  },
]

export const invalid = [
  { values: { width: 0 } },
  { values: { height: -1080 } },
  { values: { width: 0.0001 } },
  { values: { height: 1e13 } },
]
