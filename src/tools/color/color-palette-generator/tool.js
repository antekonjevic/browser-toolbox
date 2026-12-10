// The colors that go with a color on the color wheel.
import { FORMAT_FIELD, readColor, writeColor, writeHex } from '#lib/color/color.js'
import { valuesText } from '#lib/color/css.js'
import { SCHEMES, harmony } from '#lib/color/palette.js'

export const outputLabel = 'Palette'

export const fields = [
  { id: 'color', type: 'color', label: 'Base color', default: '#1c7ed6' },
  { id: 'scheme', type: 'select', label: 'Color scheme', data: SCHEMES, default: 'analogous' },
  FORMAT_FIELD,
  { id: 'variables', type: 'switch', label: 'As CSS variables', default: false },
]

export function build({ color, scheme, format, variables }) {
  const colors = harmony(readColor(color, 'The base color'), scheme)
  return {
    colors: colors.map((item) => ({ color: writeHex(item), label: writeHex(item) })),
    text: valuesText(
      colors.map((item, index) => [`color-${index + 1}`, writeColor(item, format)]),
      variables,
    ),
  }
}

export const examples = [
  {
    values: { color: '#1c7ed6', scheme: 'analogous' },
    output: {
      colors: [
        { color: '#1cd6d1', label: '#1cd6d1' },
        { color: '#1c7ed6', label: '#1c7ed6' },
        { color: '#1c21d6', label: '#1c21d6' },
      ],
      text: '#1cd6d1\n#1c7ed6\n#1c21d6',
    },
  },
  {
    values: { color: '#ff8800', scheme: 'triadic', format: 'hsl', variables: true },
    output: {
      colors: [
        { color: '#ff8800', label: '#ff8800' },
        { color: '#00ff88', label: '#00ff88' },
        { color: '#8800ff', label: '#8800ff' },
      ],
      text: ':root {\n  --color-1: hsl(32, 100%, 50%);\n  --color-2: hsl(152, 100%, 50%);\n  --color-3: hsl(272, 100%, 50%);\n}',
    },
  },
  {
    values: { color: 'oklch(70% 0.15 150)', scheme: 'monochromatic', format: 'oklch' },
    output: {
      colors: [
        { color: '#1e4c2b', label: '#1e4c2b' },
        { color: '#34834a', label: '#34834a' },
        { color: '#4cb86a', label: '#4cb86a' },
        { color: '#83ce98', label: '#83ce98' },
        { color: '#bae3c5', label: '#bae3c5' },
      ],
      text: 'oklch(37.62% 0.07576 150.42)\noklch(54.66% 0.11699 150.01)\noklch(70% 0.15 150)\noklch(78.67% 0.10716 152.23)\noklch(87.89% 0.06 153.75)',
    },
  },
  {
    values: { color: 'rgb(214, 28, 126)', scheme: 'tetradic', format: 'rgb' },
    output: {
      colors: [
        { color: '#d61c7e', label: '#d61c7e' },
        { color: '#d6741c', label: '#d6741c' },
        { color: '#1cd674', label: '#1cd674' },
        { color: '#1c7ed6', label: '#1c7ed6' },
      ],
      text: 'rgb(214, 28, 126)\nrgb(214, 116, 28)\nrgb(28, 214, 116)\nrgb(28, 126, 214)',
    },
  },
]

export const invalid = [{ values: { color: 'blue' } }, { values: { color: '' } }]
