// Text that glitches: two copies of it, cut into slices that jump.
import { cssNumber, cssRule, px } from '#lib/color/css.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 220, htmlLabel: 'HTML' }

export const fields = [
  { id: 'text', type: 'text', label: 'Text', default: 'GLITCH', required: true },
  { id: 'size', type: 'number', label: 'Font size', default: 72, min: 8, max: 400, suffix: 'px' },
  { id: 'color', type: 'color', label: 'Text color', default: '#ffffff' },
  { id: 'back', type: 'color', label: 'Background', default: '#111111' },
  { id: 'first', type: 'color', label: 'First glitch color', default: '#00fff9' },
  { id: 'second', type: 'color', label: 'Second glitch color', default: '#ff00c1' },
  {
    id: 'shift',
    type: 'number',
    label: 'How far the slices jump',
    default: 3,
    min: 1,
    max: 50,
    suffix: 'px',
  },
  {
    id: 'speed',
    type: 'number',
    label: 'Time for one round',
    default: 2,
    min: 0.2,
    max: 60,
    suffix: 's',
  },
]

// The slice of the text each copy shows at each tenth of a round: what is cut
// from the top and from the bottom, in percent.
const SLICES = {
  'glitch-top': [
    [42, 50],
    [12, 79],
    [66, 12],
    [25, 58],
    [80, 5],
    [5, 90],
    [54, 30],
    [33, 45],
    [71, 18],
    [18, 70],
    [60, 24],
  ],
  'glitch-bottom': [
    [25, 62],
    [70, 10],
    [8, 83],
    [55, 28],
    [36, 47],
    [84, 3],
    [15, 72],
    [62, 20],
    [45, 40],
    [3, 88],
    [76, 14],
  ],
}

const keyframes = (name) =>
  `@keyframes ${name} {\n${SLICES[name].map(([top, bottom], index) => `  ${index * 10}% {\n    clip-path: inset(${top}% 0 ${bottom}% 0);\n  }`).join('\n')}\n}`

export function build({ text, size, color, back, first, second, shift, speed }) {
  const behind = hexColor(back, 'The background')
  const word = escapeHtml(text.trim())
  const copy = (side, tint, name, time) =>
    cssRule(`.glitch::${side}`, [
      ['left', px(side === 'before' ? shift : -shift)],
      ['text-shadow', `${px(side === 'before' ? -shift : shift)} 0 ${tint}`],
      ['animation', `${name} ${cssNumber(time)}s infinite linear alternate-reverse`],
    ])
  return {
    text: [
      cssRule('.glitch', [
        ['position', 'relative'],
        ['margin', '0'],
        ['font', `bold ${px(size)}/1 system-ui, sans-serif`],
        ['color', hexColor(color, 'The text color')],
        ['background', behind],
      ]),
      // Each copy lies on the text and hides it where its slice is.
      cssRule('.glitch::before,\n.glitch::after', [
        ['content', 'attr(data-text)'],
        ['position', 'absolute'],
        ['top', '0'],
        ['width', '100%'],
        ['background', behind],
      ]),
      copy('before', hexColor(first, 'The first glitch color'), 'glitch-top', speed),
      copy('after', hexColor(second, 'The second glitch color'), 'glitch-bottom', speed * 1.5),
      keyframes('glitch-top'),
      keyframes('glitch-bottom'),
      // Flicker is not for everyone: it stops for those who ask for less motion.
      '@media (prefers-reduced-motion: reduce) {\n  .glitch::before,\n  .glitch::after {\n    display: none;\n  }\n}',
    ].join('\n\n'),
    html: `<p class="glitch" data-text="${word}">${word}</p>`,
    stage: `body { background: ${behind}; }`,
  }
}

export const examples = [
  {
    values: { text: 'GLITCH', size: 72, shift: 3, speed: 2 },
    output: {
      text: '.glitch {\n  position: relative;\n  margin: 0;\n  font: bold 72px/1 system-ui, sans-serif;\n  color: #ffffff;\n  background: #111111;\n}\n\n.glitch::before,\n.glitch::after {\n  content: attr(data-text);\n  position: absolute;\n  top: 0;\n  width: 100%;\n  background: #111111;\n}\n\n.glitch::before {\n  left: 3px;\n  text-shadow: -3px 0 #00fff9;\n  animation: glitch-top 2s infinite linear alternate-reverse;\n}\n\n.glitch::after {\n  left: -3px;\n  text-shadow: 3px 0 #ff00c1;\n  animation: glitch-bottom 3s infinite linear alternate-reverse;\n}\n\n@keyframes glitch-top {\n  0% {\n    clip-path: inset(42% 0 50% 0);\n  }\n  10% {\n    clip-path: inset(12% 0 79% 0);\n  }\n  20% {\n    clip-path: inset(66% 0 12% 0);\n  }\n  30% {\n    clip-path: inset(25% 0 58% 0);\n  }\n  40% {\n    clip-path: inset(80% 0 5% 0);\n  }\n  50% {\n    clip-path: inset(5% 0 90% 0);\n  }\n  60% {\n    clip-path: inset(54% 0 30% 0);\n  }\n  70% {\n    clip-path: inset(33% 0 45% 0);\n  }\n  80% {\n    clip-path: inset(71% 0 18% 0);\n  }\n  90% {\n    clip-path: inset(18% 0 70% 0);\n  }\n  100% {\n    clip-path: inset(60% 0 24% 0);\n  }\n}\n\n@keyframes glitch-bottom {\n  0% {\n    clip-path: inset(25% 0 62% 0);\n  }\n  10% {\n    clip-path: inset(70% 0 10% 0);\n  }\n  20% {\n    clip-path: inset(8% 0 83% 0);\n  }\n  30% {\n    clip-path: inset(55% 0 28% 0);\n  }\n  40% {\n    clip-path: inset(36% 0 47% 0);\n  }\n  50% {\n    clip-path: inset(84% 0 3% 0);\n  }\n  60% {\n    clip-path: inset(15% 0 72% 0);\n  }\n  70% {\n    clip-path: inset(62% 0 20% 0);\n  }\n  80% {\n    clip-path: inset(45% 0 40% 0);\n  }\n  90% {\n    clip-path: inset(3% 0 88% 0);\n  }\n  100% {\n    clip-path: inset(76% 0 14% 0);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .glitch::before,\n  .glitch::after {\n    display: none;\n  }\n}',
      html: '<p class="glitch" data-text="GLITCH">GLITCH</p>',
      stage: 'body { background: #111111; }',
    },
  },
  {
    values: {
      text: ' Rock & "Roll" ',
      size: 40,
      color: '#000',
      back: '#fff',
      first: '#f00',
      second: '#00f',
      shift: 1.5,
      speed: 0.5,
    },
    includes: {
      html: '<p class="glitch" data-text="Rock &amp; &quot;Roll&quot;">Rock &amp; &quot;Roll&quot;</p>',
      stage: 'body { background: #ffffff; }',
    },
  },
]

export const invalid = [
  { values: { color: 'white' } },
  { values: { back: '' } },
  { values: { first: 'cyan' } },
  { values: { second: 'magenta' } },
]
