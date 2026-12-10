// A size that grows in a straight line between two screen widths.
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'min', type: 'number', label: 'Smallest size', default: 16, min: 0, suffix: 'px' },
  { id: 'max', type: 'number', label: 'Largest size', default: 24, min: 0, suffix: 'px' },
  {
    id: 'from',
    type: 'number',
    label: 'Screen width it starts growing at',
    default: 320,
    min: 0,
    suffix: 'px',
  },
  {
    id: 'to',
    type: 'number',
    label: 'Screen width it stops growing at',
    default: 1280,
    min: 0,
    suffix: 'px',
  },
  { id: 'root', type: 'number', label: 'Root font size', default: 16, min: 0.01, suffix: 'px' },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Write sizes in',
    data: [
      { value: 'rem', label: 'rem' },
      { value: 'px', label: 'px' },
    ],
    default: 'rem',
  },
]

export const outputs = [
  { id: 'clamp', label: 'CSS value' },
  { id: 'css', label: 'As a font size' },
  { id: 'vw', label: 'Part that follows the screen', decimals: 4, suffix: 'vw' },
  { id: 'fixed', label: 'Part that stays the same', decimals: 4 },
]

// Four decimals are less than a hundredth of a pixel on any screen.
const round = (value) => Math.round(value * 10000) / 10000

export function calculate({ min, max, from, to, root, unit }) {
  if (min > max) throw new ToolError('The smallest size is larger than the largest size.')
  if (from >= to) {
    throw new ToolError('The screen width it stops growing at must be the larger of the two.')
  }
  const size = (px) => `${round(unit === 'rem' ? px / root : px)}${unit}`
  const slope = (max - min) / (to - from)
  // The size a screen of no width would get, if the line went on that far.
  const start = min - slope * from
  const vw = round(slope * 100)
  const fixed = round(unit === 'rem' ? start / root : start)
  let middle = `${vw}vw`
  if (fixed > 0) middle = `${fixed}${unit} + ${vw}vw`
  if (fixed < 0) middle = `${vw}vw - ${-fixed}${unit}`
  const clamp = min === max ? size(min) : `clamp(${size(min)}, ${middle}, ${size(max)})`
  return { clamp, css: `font-size: ${clamp};`, vw, fixed: `${fixed}${unit}` }
}

export const examples = [
  {
    values: { min: 16, max: 24, from: 320, to: 1280 },
    results: {
      clamp: 'clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)',
      css: 'font-size: clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem);',
      vw: 0.8333,
      fixed: '0.8333rem',
    },
  },
  {
    values: { min: 32, max: 64, from: 400, to: 1200, unit: 'px' },
    results: {
      clamp: 'clamp(32px, 16px + 4vw, 64px)',
      css: 'font-size: clamp(32px, 16px + 4vw, 64px);',
      vw: 4,
      fixed: '16px',
    },
  },
  {
    values: { min: 16, max: 80, from: 320, to: 1280 },
    results: {
      clamp: 'clamp(1rem, 6.6667vw - 0.3333rem, 5rem)',
      css: 'font-size: clamp(1rem, 6.6667vw - 0.3333rem, 5rem);',
      vw: 6.6667,
      fixed: '-0.3333rem',
    },
  },
  {
    values: { min: 0, max: 48, from: 0, to: 960 },
    results: {
      clamp: 'clamp(0rem, 5vw, 3rem)',
      css: 'font-size: clamp(0rem, 5vw, 3rem);',
      vw: 5,
      fixed: '0rem',
    },
  },
  {
    values: { min: 20, max: 20 },
    results: { clamp: '1.25rem', css: 'font-size: 1.25rem;', vw: 0, fixed: '1.25rem' },
  },
]

export const invalid = [
  { values: { min: 24, max: 16 } },
  { values: { from: 1280, to: 320 } },
  { values: { from: 800, to: 800 } },
]
