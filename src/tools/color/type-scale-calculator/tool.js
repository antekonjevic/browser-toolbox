// Font sizes that grow by one ratio from a base size.
import { cssNumber, cssRule } from '#lib/color/css.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'CSS variables'
export const preview = { height: 380 }

// The ratios type scales are built on, with the names music gives them.
const RATIOS = [
  ['1.067', 'Minor second'],
  ['1.125', 'Major second'],
  ['1.2', 'Minor third'],
  ['1.25', 'Major third'],
  ['1.333', 'Perfect fourth'],
  ['1.414', 'Augmented fourth'],
  ['1.5', 'Perfect fifth'],
  ['1.618', 'Golden ratio'],
]

export const fields = [
  { id: 'base', type: 'number', label: 'Base size', default: 16, min: 1, max: 200, suffix: 'px' },
  {
    id: 'ratio',
    type: 'select',
    label: 'Ratio',
    data: [
      ...RATIOS.map(([value, name]) => ({ value, label: `${value} (${name})` })),
      { value: 'own', label: 'Another ratio' },
    ],
    default: '1.25',
  },
  {
    id: 'own',
    type: 'number',
    label: 'Your ratio',
    default: 1.3,
    min: 1.01,
    max: 4,
    show: ({ ratio }) => ratio === 'own',
  },
  {
    id: 'up',
    type: 'number',
    label: 'Sizes above the base',
    default: 6,
    min: 0,
    max: 12,
    integer: true,
  },
  {
    id: 'down',
    type: 'number',
    label: 'Sizes below the base',
    default: 2,
    min: 0,
    max: 6,
    integer: true,
  },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Write sizes in',
    data: [
      { value: 'rem', label: 'rem (of 16px)' },
      { value: 'px', label: 'px' },
    ],
    default: 'rem',
  },
  { id: 'sample', type: 'text', label: 'Sample text', default: 'The quick brown fox' },
]

export function build({ base, ratio, own, up, down, unit, sample }) {
  const factor = ratio === 'own' ? own : Number(ratio)
  const steps = Array.from({ length: up + down + 1 }, (_, index) => {
    const step = up - index
    const size = base * factor ** step
    return {
      step,
      pixels: cssNumber(size),
      written: unit === 'rem' ? `${cssNumber(size / 16, 4)}rem` : `${cssNumber(size)}px`,
    }
  })
  if (Number(steps[0].pixels) > 2000) {
    throw new ToolError(
      'The largest size is over 2,000 pixels. Choose a smaller ratio or fewer sizes.',
    )
  }
  const text = escapeHtml(sample.trim() || 'The quick brown fox')
  return {
    text: cssRule(
      ':root',
      steps.map(({ step, written }) => [`--step-${step}`, written]),
    ),
    html: steps
      .map(
        ({ step, pixels }) =>
          `<p style="font-size: var(--step-${step})"><small>step ${step}, ${pixels}px</small>${text}</p>`,
      )
      .join(''),
    stage:
      'body { display: block; place-items: normal; overflow: auto; } p { margin: 0 0 12px; line-height: 1.2; white-space: nowrap; } ' +
      'small { display: block; font: 12px/1.5 ui-monospace, monospace; color: #495057; }',
  }
}

export const examples = [
  {
    values: { base: 16, ratio: '1.25', up: 6, down: 2 },
    includes: {
      text: ':root {\n  --step-6: 3.8147rem;\n  --step-5: 3.0518rem;\n  --step-4: 2.4414rem;\n  --step-3: 1.9531rem;\n  --step-2: 1.5625rem;\n  --step-1: 1.25rem;\n  --step-0: 1rem;\n  --step--1: 0.8rem;\n  --step--2: 0.64rem;\n}',
    },
  },
  {
    values: { base: 18, ratio: '1.5', up: 2, down: 1, unit: 'px', sample: ' Fish & <chips> ' },
    output: {
      text: ':root {\n  --step-2: 40.5px;\n  --step-1: 27px;\n  --step-0: 18px;\n  --step--1: 12px;\n}',
      html: '<p style="font-size: var(--step-2)"><small>step 2, 40.5px</small>Fish &amp; &lt;chips&gt;</p><p style="font-size: var(--step-1)"><small>step 1, 27px</small>Fish &amp; &lt;chips&gt;</p><p style="font-size: var(--step-0)"><small>step 0, 18px</small>Fish &amp; &lt;chips&gt;</p><p style="font-size: var(--step--1)"><small>step -1, 12px</small>Fish &amp; &lt;chips&gt;</p>',
      stage:
        'body { display: block; place-items: normal; overflow: auto; } p { margin: 0 0 12px; line-height: 1.2; white-space: nowrap; } small { display: block; font: 12px/1.5 ui-monospace, monospace; color: #495057; }',
    },
  },
  {
    values: { base: 10, ratio: 'own', own: 2, up: 3, down: 0, sample: ' ' },
    output: {
      text: ':root {\n  --step-3: 5rem;\n  --step-2: 2.5rem;\n  --step-1: 1.25rem;\n  --step-0: 0.625rem;\n}',
      html: '<p style="font-size: var(--step-3)"><small>step 3, 80px</small>The quick brown fox</p><p style="font-size: var(--step-2)"><small>step 2, 40px</small>The quick brown fox</p><p style="font-size: var(--step-1)"><small>step 1, 20px</small>The quick brown fox</p><p style="font-size: var(--step-0)"><small>step 0, 10px</small>The quick brown fox</p>',
      stage:
        'body { display: block; place-items: normal; overflow: auto; } p { margin: 0 0 12px; line-height: 1.2; white-space: nowrap; } small { display: block; font: 12px/1.5 ui-monospace, monospace; color: #495057; }',
    },
  },
]

export const invalid = [{ values: { base: 200, ratio: 'own', own: 4, up: 12 } }]
