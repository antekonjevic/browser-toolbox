// The curve of a CSS easing: how far along a change is at each moment.
import { cssNumber, cssRule } from '#lib/color/css.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'CSS'
export const preview = { height: 150 }

// The curves CSS has names for, and one that overshoots.
export const PRESETS = [
  { label: 'ease', curve: [0.25, 0.1, 0.25, 1] },
  { label: 'linear', curve: [0, 0, 1, 1] },
  { label: 'ease-in', curve: [0.42, 0, 1, 1] },
  { label: 'ease-out', curve: [0, 0, 0.58, 1] },
  { label: 'ease-in-out', curve: [0.42, 0, 0.58, 1] },
  { label: 'Overshoot', curve: [0.34, 1.56, 0.64, 1] },
]

export const fields = [
  {
    id: 'curve',
    type: 'text',
    label: 'Curve (x1, y1, x2, y2)',
    default: '0.25, 0.1, 0.25, 1',
    required: true,
  },
  {
    id: 'duration',
    type: 'number',
    label: 'Duration',
    default: 1.5,
    min: 0.1,
    max: 30,
    suffix: 's',
  },
]

export const outputs = [{ id: 'name', label: 'In CSS, this curve is also called', wide: true }]

/** The four numbers as the field writes them. */
export const curveText = (curve) => curve.map((part) => cssNumber(part)).join(', ')

/**
 * The four numbers of a curve from text: "0.25, 0.1, 0.25, 1", with spaces
 * for commas, or as CSS writes it, "cubic-bezier(0.25, 0.1, 0.25, 1)".
 */
export function readCurve(text) {
  const inside = /^(?:cubic-bezier\s*\(([^()]*)\)|([^()]*))$/i.exec(text.trim())
  const parts = (inside?.[1] ?? inside?.[2] ?? '').split(/[\s,]+/).filter((part) => part !== '')
  const curve = parts.map(Number)
  if (curve.length !== 4 || curve.some((part) => !Number.isFinite(part))) {
    throw new ToolError('Enter the four numbers of the curve, such as 0.25, 0.1, 0.25, 1.')
  }
  const [x1, y1, x2, y2] = curve
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) {
    throw new ToolError(
      'The first and the third number (x1 and x2) must be from 0 to 1: time cannot run backward.',
    )
  }
  if (Math.abs(y1) > 10 || Math.abs(y2) > 10) {
    throw new ToolError('The second and the fourth number (y1 and y2) must be from -10 to 10.')
  }
  return curve
}

export function build({ curve, duration }) {
  const numbers = readCurve(curve)
  const value = `cubic-bezier(${curveText(numbers)})`
  const named = PRESETS.slice(0, 5).find((preset) => curveText(preset.curve) === curveText(numbers))
  return {
    name: named ? named.label : 'It has no name.',
    value,
    text: cssRule('.eased', [
      ['animation-timing-function', value],
      ['transition-timing-function', value],
    ]),
    html:
      '<div class="lane"><small>This curve</small><div class="ball eased"></div></div>' +
      '<div class="lane"><small>A steady pace (linear)</small><div class="ball"></div></div>',
    // The balls go to and fro; the one above with the curve, the one below steadily.
    stage:
      'body { display: block; place-items: normal; } .lane { margin-bottom: 8px; } ' +
      'small { display: block; font-size: 12px; color: #495057; } ' +
      `.ball { width: 32px; height: 32px; border-radius: 50%; background: #868e96; animation: travel ${cssNumber(duration)}s linear infinite alternate; } ` +
      '.eased { background: #1c7ed6; } ' +
      '@keyframes travel { to { transform: translateX(calc(100vw - 64px)); } }',
  }
}

export const examples = [
  {
    values: { curve: '0.42, 0, 0.58, 1', duration: 1.5 },
    includes: {
      name: 'ease-in-out',
      value: 'cubic-bezier(0.42, 0, 0.58, 1)',
      text: '.eased {\n  animation-timing-function: cubic-bezier(0.42, 0, 0.58, 1);\n  transition-timing-function: cubic-bezier(0.42, 0, 0.58, 1);\n}',
    },
  },
  {
    values: { curve: 'cubic-bezier(.34 1.56 .64 1)' },
    includes: { name: 'It has no name.', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  },
  {
    values: { curve: ' 0,0,1,1 ' },
    includes: { name: 'linear', value: 'cubic-bezier(0, 0, 1, 1)' },
  },
  {
    values: { curve: '0.123456 -0.5 1 2.999' },
    includes: { value: 'cubic-bezier(0.12, -0.5, 1, 3)' },
  },
]

export const invalid = [
  { values: { curve: '0.25, 0.1, 0.25' } },
  { values: { curve: '0.25, 0.1, 0.25, 1, 0' } },
  { values: { curve: 'ease' } },
  { values: { curve: 'cubic-bezier(a, b, c, d)' } },
  { values: { curve: '1.2, 0, 0.5, 1' } },
  { values: { curve: '0.2, 0, -0.5, 1' } },
  { values: { curve: '0.2, 11, 0.5, 1' } },
  { values: { curve: '0.2, 0, 0.5, -11' } },
  { values: { curve: 'steps(4)' } },
]
