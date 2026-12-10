// The corners of a box, each with its own radius.
import { cssNumber, cssRule } from '#lib/color/css.js'

export const outputLabel = 'CSS'
export const preview = { height: 220 }

const corner = (id, label) => ({ id, type: 'number', label, default: 24, min: 0, max: 1000 })

export const fields = [
  corner('topLeft', 'Top left'),
  corner('topRight', 'Top right'),
  corner('bottomLeft', 'Bottom left'),
  corner('bottomRight', 'Bottom right'),
  {
    id: 'unit',
    type: 'segmented',
    label: 'Unit',
    data: [
      { value: 'px', label: 'px' },
      { value: '%', label: '%' },
    ],
    default: 'px',
  },
]

export function build({ topLeft, topRight, bottomRight, bottomLeft, unit }) {
  // CSS goes round from the top left; a value left out is the one across from it.
  const corners = [topLeft, topRight, bottomRight, bottomLeft]
  if (corners[3] === corners[1]) corners.pop()
  if (corners.length === 3 && corners[2] === corners[0]) corners.pop()
  if (corners.length === 2 && corners[1] === corners[0]) corners.pop()
  const value = corners.map((size) => (size === 0 ? '0' : `${cssNumber(size)}${unit}`)).join(' ')
  return {
    text: cssRule('.box', [['border-radius', value]]),
    html: '<div class="box"></div>',
    stage: '.box { width: 220px; height: 140px; background: #1c7ed6; }',
  }
}

export const examples = [
  {
    values: { topLeft: 24, topRight: 24, bottomRight: 24, bottomLeft: 24 },
    includes: { text: '.box {\n  border-radius: 24px;\n}' },
  },
  {
    values: { topLeft: 40, topRight: 8, bottomRight: 40, bottomLeft: 8 },
    includes: { text: '.box {\n  border-radius: 40px 8px;\n}' },
  },
  {
    values: { topLeft: 16, topRight: 16, bottomRight: 0, bottomLeft: 0 },
    includes: { text: '.box {\n  border-radius: 16px 16px 0 0;\n}' },
  },
  {
    values: { topLeft: 50, topRight: 20, bottomRight: 30, bottomLeft: 20, unit: '%' },
    includes: { text: '.box {\n  border-radius: 50% 20% 30%;\n}' },
  },
  {
    values: { topLeft: 12.5, topRight: 0, bottomRight: 12.5, bottomLeft: 4 },
    includes: { text: '.box {\n  border-radius: 12.5px 0 12.5px 4px;\n}' },
  },
]
