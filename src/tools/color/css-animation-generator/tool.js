// A ready-made animation with its @keyframes.
import { cssNumber, cssRule } from '#lib/color/css.js'

export const outputLabel = 'CSS'
export const preview = { height: 220 }

const slide = (from) => [
  ['from', [`transform: ${from}`, 'opacity: 0']],
  ['to', ['transform: translate(0)', 'opacity: 1']],
]

// Each animation: its name in the list, and what holds at each point of it.
const EFFECTS = {
  'fade-in': [
    'Fade in',
    [
      ['from', ['opacity: 0']],
      ['to', ['opacity: 1']],
    ],
  ],
  'fade-out': [
    'Fade out',
    [
      ['from', ['opacity: 1']],
      ['to', ['opacity: 0']],
    ],
  ],
  'slide-in-left': ['Slide in from the left', slide('translateX(-100%)')],
  'slide-in-right': ['Slide in from the right', slide('translateX(100%)')],
  'slide-in-top': ['Slide in from the top', slide('translateY(-100%)')],
  'slide-in-bottom': ['Slide in from the bottom', slide('translateY(100%)')],
  'zoom-in': [
    'Zoom in',
    [
      ['from', ['transform: scale(0.5)', 'opacity: 0']],
      ['to', ['transform: scale(1)', 'opacity: 1']],
    ],
  ],
  'zoom-out': [
    'Zoom out',
    [
      ['from', ['transform: scale(1)', 'opacity: 1']],
      ['to', ['transform: scale(0.5)', 'opacity: 0']],
    ],
  ],
  bounce: [
    'Bounce',
    [
      ['0%, 100%', ['transform: translateY(0)', 'animation-timing-function: ease-out']],
      ['50%', ['transform: translateY(-30%)', 'animation-timing-function: ease-in']],
    ],
  ],
  pulse: [
    'Pulse',
    [
      ['0%, 100%', ['transform: scale(1)']],
      ['50%', ['transform: scale(1.1)']],
    ],
  ],
  shake: [
    'Shake',
    [
      ['0%, 100%', ['transform: translateX(0)']],
      ['20%, 60%', ['transform: translateX(-8px)']],
      ['40%, 80%', ['transform: translateX(8px)']],
    ],
  ],
  spin: [
    'Spin',
    [
      ['from', ['transform: rotate(0)']],
      ['to', ['transform: rotate(360deg)']],
    ],
  ],
  swing: [
    'Swing',
    [
      ['0%, 100%', ['transform: rotate(0)']],
      ['25%', ['transform: rotate(12deg)']],
      ['75%', ['transform: rotate(-12deg)']],
    ],
  ],
  flip: [
    'Flip',
    [
      ['from', ['transform: perspective(400px) rotateY(0)']],
      ['to', ['transform: perspective(400px) rotateY(360deg)']],
    ],
  ],
}

const choices = (...values) => values.map((value) => ({ value, label: value }))

export const fields = [
  {
    id: 'effect',
    type: 'select',
    label: 'Animation',
    data: Object.entries(EFFECTS).map(([value, [label]]) => ({ value, label })),
    default: 'fade-in',
  },
  {
    id: 'duration',
    type: 'number',
    label: 'Duration',
    default: 1,
    min: 0.05,
    max: 120,
    suffix: 's',
  },
  {
    id: 'timing',
    type: 'select',
    label: 'Easing',
    data: choices('ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out'),
    default: 'ease',
  },
  {
    id: 'delay',
    type: 'number',
    label: 'Delay before it starts',
    default: 0,
    min: 0,
    max: 120,
    suffix: 's',
  },
  {
    id: 'count',
    type: 'select',
    label: 'Times it plays',
    data: [
      { value: '1', label: 'Once' },
      { value: '2', label: 'Twice' },
      { value: '3', label: 'Three times' },
      { value: 'infinite', label: 'Without end' },
    ],
    default: 'infinite',
  },
  {
    id: 'direction',
    type: 'select',
    label: 'Direction',
    data: choices('normal', 'reverse', 'alternate', 'alternate-reverse'),
    default: 'normal',
  },
  {
    id: 'fill',
    type: 'select',
    label: 'Before it starts and after it ends',
    data: [
      { value: 'none', label: 'As if there were no animation (none)' },
      { value: 'forwards', label: 'Stays as it ends (forwards)' },
      { value: 'backwards', label: 'Waits as it starts (backwards)' },
      { value: 'both', label: 'Both' },
    ],
    default: 'both',
  },
]

export function build({ effect, duration, timing, delay, count, direction, fill }) {
  // The short form: what is left out is what CSS takes anyway. A delay is the
  // second time in it, so it can only follow the duration.
  const parts = [
    effect,
    `${cssNumber(duration)}s`,
    timing,
    ...(delay === 0 ? [] : [`${cssNumber(delay)}s`]),
    ...(count === '1' ? [] : [count]),
    ...(direction === 'normal' ? [] : [direction]),
    ...(fill === 'none' ? [] : [fill]),
  ]
  const frames = EFFECTS[effect][1]
    .map(
      ([at, declarations]) =>
        `  ${at} {\n${declarations.map((line) => `    ${line};`).join('\n')}\n  }`,
    )
    .join('\n')
  return {
    text: `${cssRule('.animated', [['animation', parts.join(' ')]])}\n\n@keyframes ${effect} {\n${frames}\n}`,
    html: '<div class="animated"></div>',
    stage:
      'body { overflow: hidden; } ' +
      '.animated { width: 96px; height: 96px; border-radius: 12px; background: #1c7ed6; }',
  }
}

export const examples = [
  {
    values: { effect: 'fade-in', duration: 1, timing: 'ease', count: 'infinite' },
    includes: {
      text: '.animated {\n  animation: fade-in 1s ease infinite both;\n}\n\n@keyframes fade-in {\n  from {\n    opacity: 0;\n  }\n  to {\n    opacity: 1;\n  }\n}',
    },
  },
  {
    values: {
      effect: 'slide-in-left',
      duration: 0.4,
      timing: 'ease-out',
      delay: 0.25,
      count: '1',
      fill: 'none',
    },
    includes: {
      text: '.animated {\n  animation: slide-in-left 0.4s ease-out 0.25s;\n}\n\n@keyframes slide-in-left {\n  from {\n    transform: translateX(-100%);\n    opacity: 0;\n  }\n  to {\n    transform: translate(0);\n    opacity: 1;\n  }\n}',
    },
  },
  {
    values: {
      effect: 'bounce',
      duration: 0.8,
      timing: 'linear',
      direction: 'alternate',
      count: '3',
      fill: 'forwards',
    },
    includes: {
      text: '.animated {\n  animation: bounce 0.8s linear 3 alternate forwards;\n}\n\n@keyframes bounce {\n  0%, 100% {\n    transform: translateY(0);\n    animation-timing-function: ease-out;\n  }\n  50% {\n    transform: translateY(-30%);\n    animation-timing-function: ease-in;\n  }\n}',
    },
  },
  {
    values: { effect: 'shake', duration: 0.5, count: '2', direction: 'reverse', fill: 'backwards' },
    includes: {
      text: '.animated {\n  animation: shake 0.5s ease 2 reverse backwards;\n}\n\n@keyframes shake {\n  0%, 100% {\n    transform: translateX(0);\n  }\n  20%, 60% {\n    transform: translateX(-8px);\n  }\n  40%, 80% {\n    transform: translateX(8px);\n  }\n}',
    },
  },
  ...Object.keys(EFFECTS).map((effect) => ({
    values: { effect },
    includes: { html: '<div class="animated"></div>' },
  })),
]
