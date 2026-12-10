// Soft UI: a shape that seems pushed out of its background, or into it.
import { readHex, writeHex } from '#lib/color/color.js'
import { cssRule, px } from '#lib/color/css.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 260 }

export const fields = [
  { id: 'color', type: 'color', label: 'Color of the surface', default: '#e0e5ec' },
  {
    id: 'shape',
    type: 'select',
    label: 'Shape',
    data: [
      { value: 'flat', label: 'Flat' },
      { value: 'concave', label: 'Concave (a hollow)' },
      { value: 'convex', label: 'Convex (a bump)' },
      { value: 'pressed', label: 'Pressed in' },
    ],
    default: 'flat',
  },
  {
    id: 'distance',
    type: 'number',
    label: 'Distance of the shadows',
    default: 10,
    min: 1,
    max: 100,
    suffix: 'px',
  },
  { id: 'blur', type: 'number', label: 'Blur', default: 20, min: 0, max: 200, suffix: 'px' },
  {
    id: 'strength',
    type: 'number',
    label: 'Strength of the shadows',
    default: 15,
    min: 1,
    max: 100,
    suffix: '%',
  },
  {
    id: 'radius',
    type: 'number',
    label: 'Corner radius',
    default: 24,
    min: 0,
    max: 200,
    suffix: 'px',
  },
]

export function build({ color, shape, distance, blur, strength, radius }) {
  const surface = hexColor(color, 'The color of the surface')
  const base = readHex(surface)
  // The surface with more or less light on it: every part times the same number.
  const lit = (times) =>
    writeHex({ r: base.r * times, g: base.g * times, b: base.b * times, alpha: 1 })
  const [dark, light] = [lit(1 - strength / 100), lit(1 + strength / 100)]
  // The light comes from the top left: a hollow is dark there, a bump light.
  const [first, second] = [lit(0.9), lit(1.1)]
  const background = {
    flat: surface,
    pressed: surface,
    concave: `linear-gradient(145deg, ${first}, ${second})`,
    convex: `linear-gradient(145deg, ${second}, ${first})`,
  }[shape]
  const inset = shape === 'pressed' ? 'inset ' : ''
  const [far, soft] = [px(distance), px(blur)]
  return {
    text: cssRule('.soft', [
      ['background', background],
      ['border-radius', px(radius)],
      [
        'box-shadow',
        `${inset}${far} ${far} ${soft} ${dark}, ${inset}-${far} -${far} ${soft} ${light}`,
      ],
    ]),
    html: '<div class="soft"></div>',
    stage: `body { background: ${surface}; } .soft { width: 160px; height: 160px; }`,
  }
}

export const examples = [
  {
    values: { color: '#e0e5ec', shape: 'flat', distance: 10, blur: 20, strength: 15, radius: 24 },
    includes: {
      text: '.soft {\n  background: #e0e5ec;\n  border-radius: 24px;\n  box-shadow: 10px 10px 20px #bec3c9, -10px -10px 20px #ffffff;\n}',
    },
  },
  {
    values: { color: '#e0e5ec', shape: 'pressed', distance: 6, blur: 12, strength: 20, radius: 80 },
    includes: {
      text: '.soft {\n  background: #e0e5ec;\n  border-radius: 80px;\n  box-shadow: inset 6px 6px 12px #b3b7bd, inset -6px -6px 12px #ffffff;\n}',
    },
  },
  {
    values: { color: '#2b2f36', shape: 'convex', distance: 8, blur: 16, strength: 30, radius: 0 },
    includes: {
      text: '.soft {\n  background: linear-gradient(145deg, #2f343b, #272a31);\n  border-radius: 0;\n  box-shadow: 8px 8px 16px #1e2126, -8px -8px 16px #383d46;\n}',
    },
  },
  {
    values: { color: '#f08c00', shape: 'concave', blur: 0 },
    includes: {
      text: '.soft {\n  background: linear-gradient(145deg, #d87e00, #ff9a00);\n  border-radius: 24px;\n  box-shadow: 10px 10px 0 #cc7700, -10px -10px 0 #ffa100;\n}',
    },
  },
]

export const invalid = [{ values: { color: 'gray' } }]
