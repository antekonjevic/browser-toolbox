// A gradient for a CSS background.
import { readColor, writeHex } from '#lib/color/color.js'
import { cssNumber, cssRule } from '#lib/color/css.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'CSS'
export const preview = { height: 200 }

export const fields = [
  {
    id: 'type',
    type: 'segmented',
    label: 'Gradient',
    data: [
      { value: 'linear', label: 'Linear' },
      { value: 'radial', label: 'Radial' },
      { value: 'conic', label: 'Conic' },
    ],
    default: 'linear',
  },
  {
    id: 'angle',
    type: 'number',
    label: 'Angle',
    default: 90,
    min: 0,
    max: 360,
    suffix: '°',
    show: ({ type }) => type !== 'radial',
  },
  {
    id: 'shape',
    type: 'select',
    label: 'Shape',
    data: [
      { value: 'ellipse', label: 'Ellipse, as wide as the box' },
      { value: 'circle', label: 'Circle' },
    ],
    default: 'ellipse',
    show: ({ type }) => type === 'radial',
  },
  {
    id: 'stops',
    type: 'textarea',
    label: 'Colors, one on each line',
    description: 'A position may follow a color: #ff8800 25%.',
    default: '#ff8800\n#e64980\n#7048e8',
    rows: 3,
    required: true,
  },
  { id: 'repeat', type: 'switch', label: 'Repeat the gradient', default: false },
]

const MOST = 12
const POSITION = /\s+(\d+(?:\.\d+)?)%$/

export function build({ type, angle, shape, stops, repeat }) {
  const lines = stops
    .split('\n')
    .map((line) => line.trim().replace(/[,;]$/, ''))
    .filter((line) => line !== '')
  if (lines.length < 2) throw new ToolError('A gradient needs at least two colors.')
  if (lines.length > MOST) {
    throw new ToolError(`That is ${lines.length} colors; this tool takes up to ${MOST}.`)
  }
  const colors = lines.map((line, index) => {
    const [, position] = POSITION.exec(line) ?? []
    const color = writeHex(readColor(line.replace(POSITION, ''), `Line ${index + 1}`))
    return position === undefined ? color : `${color} ${cssNumber(Number(position))}%`
  })
  // What stands before the colors; each kind of gradient leaves out its default.
  const start = {
    linear: `${cssNumber(angle)}deg`,
    radial: shape === 'circle' ? 'circle' : null,
    conic: angle % 360 === 0 ? null : `from ${cssNumber(angle)}deg`,
  }[type]
  const parts = start === null ? colors : [start, ...colors]
  return {
    text: cssRule('.gradient', [
      ['background', `${repeat ? 'repeating-' : ''}${type}-gradient(${parts.join(', ')})`],
    ]),
    html: '<div class="gradient"></div>',
    stage: '.gradient { width: 100%; height: 100%; border-radius: 8px; }',
  }
}

export const examples = [
  {
    values: { type: 'linear', angle: 90, stops: '#ff8800\n#e64980\n#7048e8' },
    includes: {
      text: '.gradient {\n  background: linear-gradient(90deg, #ff8800, #e64980, #7048e8);\n}',
    },
  },
  {
    values: {
      type: 'radial',
      shape: 'circle',
      stops: '#fff 0%\n#1c7ed6 60%;\n\nrgb(0 0 0 / 0.5) 100%,',
    },
    includes: {
      text: '.gradient {\n  background: radial-gradient(circle, #ffffff 0%, #1c7ed6 60%, #00000080 100%);\n}',
    },
  },
  {
    values: { type: 'radial', stops: 'hsl(50, 100%, 60%)\n#f08c00' },
    includes: { text: '.gradient {\n  background: radial-gradient(#ffdd33, #f08c00);\n}' },
  },
  {
    values: { type: 'conic', angle: 45, stops: '#ff6b6b\n#ffd43b\n#51cf66\n#339af0\n#ff6b6b' },
    includes: {
      text: '.gradient {\n  background: conic-gradient(from 45deg, #ff6b6b, #ffd43b, #51cf66, #339af0, #ff6b6b);\n}',
    },
  },
  {
    values: {
      type: 'conic',
      angle: 360,
      stops: '#000 0%\n#000 12.5%\n#fff 12.5%\n#fff 25%',
      repeat: true,
    },
    includes: {
      text: '.gradient {\n  background: repeating-conic-gradient(#000000 0%, #000000 12.5%, #ffffff 12.5%, #ffffff 25%);\n}',
    },
  },
  {
    values: {
      type: 'linear',
      angle: 45,
      stops: '#1c7ed6 0%\n#1c7ed6 10%\n#fff 10%\n#fff 20%',
      repeat: true,
    },
    includes: {
      text: '.gradient {\n  background: repeating-linear-gradient(45deg, #1c7ed6 0%, #1c7ed6 10%, #ffffff 10%, #ffffff 20%);\n}',
    },
  },
]

export const invalid = [
  { values: { stops: '#ff8800' } },
  { values: { stops: '#ff8800\nblue' } },
  { values: { stops: Array.from({ length: 13 }, () => '#123').join('\n') } },
]
