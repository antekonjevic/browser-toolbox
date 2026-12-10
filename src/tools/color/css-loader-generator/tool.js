// A loading sign made of one element.
import { readHex, writeRgb } from '#lib/color/color.js'
import { cssNumber, cssRule, px } from '#lib/color/css.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 200, htmlLabel: 'HTML' }

const ringed = ({ kind }) => ['ring', 'dual'].includes(kind)

export const fields = [
  {
    id: 'kind',
    type: 'select',
    label: 'Loader',
    data: [
      { value: 'ring', label: 'Ring' },
      { value: 'dual', label: 'Ring with two arcs' },
      { value: 'dots', label: 'Three dots' },
      { value: 'bars', label: 'Three bars' },
      { value: 'pulse', label: 'Pulse' },
    ],
    default: 'ring',
  },
  { id: 'size', type: 'number', label: 'Size', default: 48, min: 8, max: 400, suffix: 'px' },
  { id: 'color', type: 'color', label: 'Color', default: '#1c7ed6' },
  {
    id: 'thickness',
    type: 'number',
    label: 'Thickness of the ring',
    default: 5,
    min: 1,
    max: 100,
    suffix: 'px',
    show: ringed,
  },
  {
    id: 'speed',
    type: 'number',
    label: 'Time for one round',
    default: 1,
    min: 0.1,
    max: 20,
    suffix: 's',
  },
]

const keyframes = (name, frames) =>
  `@keyframes ${name} {\n${frames.map(([at, declarations]) => `  ${at} {\n${declarations.map((line) => `    ${line};`).join('\n')}\n  }`).join('\n')}\n}`

export function build({ kind, size, color, thickness, speed }) {
  const ink = hexColor(color, 'The color')
  // The same color, mostly see-through: the part of a loader that waits its turn.
  const faint = writeRgb({ ...readHex(ink), alpha: 0.2 }, true)
  const time = `${cssNumber(speed)}s`
  const box = [
    ['width', px(size)],
    ['height', px(size)],
  ]
  const ring = (sides) => [
    ...box,
    ['box-sizing', 'border-box'],
    ['border', `${px(thickness)} solid ${faint}`],
    ...sides.map((side) => [`border-${side}-color`, ink]),
    ['border-radius', '50%'],
    ['animation', `loader-spin ${time} linear infinite`],
  ]
  const spin = keyframes('loader-spin', [['to', ['transform: rotate(360deg)']]])
  // The three dots are the element and its two shadows; each is dark in turn.
  const dot = size / 4
  const dots = (colors) => [
    `background: ${colors[1]}`,
    `box-shadow: -${px(dot * 1.5)} 0 ${colors[0]}, ${px(dot * 1.5)} 0 ${colors[2]}`,
  ]
  // A bar is a background of one color; its height changes.
  const bar = `linear-gradient(${ink} 0 0)`
  const heights = (tall) =>
    `background-size: ${[0, 1, 2].map((at) => `20% ${at === tall ? 100 : 40}%`).join(', ')}`
  const kinds = {
    ring: () => [cssRule('.loader', ring(['top'])), spin],
    dual: () => [cssRule('.loader', ring(['top', 'bottom'])), spin],
    dots: () => [
      cssRule('.loader', [
        ['width', px(dot)],
        ['height', px(dot)],
        ['margin', `0 ${px(dot * 1.5)}`],
        ['border-radius', '50%'],
        ['animation', `loader-dots ${time} linear infinite`],
      ]),
      keyframes('loader-dots', [
        ['0%, 100%', dots([ink, faint, faint])],
        ['33%', dots([faint, ink, faint])],
        ['66%', dots([faint, faint, ink])],
      ]),
    ],
    bars: () => [
      cssRule('.loader', [
        ...box,
        ['background', `${bar} 0 50%, ${bar} 50% 50%, ${bar} 100% 50%`],
        ['background-repeat', 'no-repeat'],
        ['animation', `loader-bars ${time} linear infinite`],
      ]),
      keyframes('loader-bars', [
        ['0%, 100%', [heights(0)]],
        ['33%', [heights(1)]],
        ['66%', [heights(2)]],
      ]),
    ],
    pulse: () => [
      cssRule('.loader', [
        ...box,
        ['border-radius', '50%'],
        ['background', ink],
        ['animation', `loader-pulse ${time} ease-out infinite`],
      ]),
      keyframes('loader-pulse', [
        ['from', ['transform: scale(0)', 'opacity: 1']],
        ['to', ['transform: scale(1)', 'opacity: 0']],
      ]),
    ],
  }
  return {
    text: kinds[kind]().join('\n\n'),
    html: '<div class="loader" role="status" aria-label="Loading"></div>',
  }
}

export const examples = [
  {
    values: { kind: 'ring', size: 48, color: '#1c7ed6', thickness: 5, speed: 1 },
    includes: {
      text: '.loader {\n  width: 48px;\n  height: 48px;\n  box-sizing: border-box;\n  border: 5px solid rgb(28 126 214 / 0.2);\n  border-top-color: #1c7ed6;\n  border-radius: 50%;\n  animation: loader-spin 1s linear infinite;\n}\n\n@keyframes loader-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}',
    },
  },
  {
    values: { kind: 'dual', size: 64, color: '#e64980', thickness: 8, speed: 1.5 },
    includes: {
      text: '.loader {\n  width: 64px;\n  height: 64px;\n  box-sizing: border-box;\n  border: 8px solid rgb(230 73 128 / 0.2);\n  border-top-color: #e64980;\n  border-bottom-color: #e64980;\n  border-radius: 50%;\n  animation: loader-spin 1.5s linear infinite;\n}\n\n@keyframes loader-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}',
    },
  },
  {
    values: { kind: 'dots', size: 48, color: '#212529', speed: 0.9 },
    includes: {
      text: '.loader {\n  width: 12px;\n  height: 12px;\n  margin: 0 18px;\n  border-radius: 50%;\n  animation: loader-dots 0.9s linear infinite;\n}\n\n@keyframes loader-dots {\n  0%, 100% {\n    background: rgb(33 37 41 / 0.2);\n    box-shadow: -18px 0 #212529, 18px 0 rgb(33 37 41 / 0.2);\n  }\n  33% {\n    background: #212529;\n    box-shadow: -18px 0 rgb(33 37 41 / 0.2), 18px 0 rgb(33 37 41 / 0.2);\n  }\n  66% {\n    background: rgb(33 37 41 / 0.2);\n    box-shadow: -18px 0 rgb(33 37 41 / 0.2), 18px 0 #212529;\n  }\n}',
    },
  },
  {
    values: { kind: 'bars', size: 40, color: '#2f9e44', speed: 1.2 },
    includes: {
      text: '.loader {\n  width: 40px;\n  height: 40px;\n  background: linear-gradient(#2f9e44 0 0) 0 50%, linear-gradient(#2f9e44 0 0) 50% 50%, linear-gradient(#2f9e44 0 0) 100% 50%;\n  background-repeat: no-repeat;\n  animation: loader-bars 1.2s linear infinite;\n}\n\n@keyframes loader-bars {\n  0%, 100% {\n    background-size: 20% 100%, 20% 40%, 20% 40%;\n  }\n  33% {\n    background-size: 20% 40%, 20% 100%, 20% 40%;\n  }\n  66% {\n    background-size: 20% 40%, 20% 40%, 20% 100%;\n  }\n}',
    },
  },
  {
    values: { kind: 'pulse', size: 56, color: '#f08c00', speed: 2 },
    includes: {
      text: '.loader {\n  width: 56px;\n  height: 56px;\n  border-radius: 50%;\n  background: #f08c00;\n  animation: loader-pulse 2s ease-out infinite;\n}\n\n@keyframes loader-pulse {\n  from {\n    transform: scale(0);\n    opacity: 1;\n  }\n  to {\n    transform: scale(1);\n    opacity: 0;\n  }\n}',
    },
  },
]

export const invalid = [{ values: { color: 'blue' } }]
