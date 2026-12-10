// A real checkbox, drawn the way the form says.
import { cssNumber, cssRule, px } from '#lib/color/css.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 140, htmlLabel: 'HTML' }

export const fields = [
  { id: 'size', type: 'number', label: 'Size', default: 22, min: 8, max: 200, suffix: 'px' },
  {
    id: 'radius',
    type: 'number',
    label: 'Corner radius',
    default: 5,
    min: 0,
    max: 100,
    suffix: 'px',
  },
  { id: 'color', type: 'color', label: 'Color when checked', default: '#1c7ed6' },
  { id: 'mark', type: 'color', label: 'Color of the check mark', default: '#ffffff' },
  { id: 'border', type: 'color', label: 'Border when not checked', default: '#868e96' },
  {
    id: 'line',
    type: 'number',
    label: 'Thickness of the border',
    default: 2,
    min: 1,
    max: 20,
    suffix: 'px',
  },
  {
    id: 'speed',
    type: 'number',
    label: 'Time to appear',
    default: 120,
    min: 0,
    max: 5000,
    suffix: 'ms',
  },
  { id: 'label', type: 'text', label: 'Text beside it', default: 'Remember me' },
]

export function build({ size, radius, color, mark, border, line, speed, label }) {
  const fill = hexColor(color, 'The color when checked')
  const time = `${cssNumber(speed)}ms`
  const text = label.trim()
  return {
    text: [
      // Without its own looks, the checkbox is a box to draw in; it stays a checkbox.
      cssRule('.checkbox', [
        ['appearance', 'none'],
        ['display', 'inline-grid'],
        ['place-content', 'center'],
        ['box-sizing', 'border-box'],
        ['width', px(size)],
        ['height', px(size)],
        ['margin', '0 8px 0 0'],
        ['vertical-align', 'middle'],
        ['border', `${px(line)} solid ${hexColor(border, 'The border')}`],
        ['border-radius', px(radius)],
        ['cursor', 'pointer'],
        ['transition', `background-color ${time}, border-color ${time}`],
      ]),
      cssRule('.checkbox::before', [
        ['content', '""'],
        ['width', px(size * 0.6)],
        ['height', px(size * 0.6)],
        ['background', hexColor(mark, 'The color of the check mark')],
        ['clip-path', 'polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0, 43% 62%)'],
        ['transform', 'scale(0)'],
        ['transition', `transform ${time}`],
      ]),
      cssRule('.checkbox:checked', [
        ['background', fill],
        ['border-color', fill],
      ]),
      cssRule('.checkbox:checked::before', [['transform', 'scale(1)']]),
      cssRule('.checkbox:focus-visible', [
        ['outline', `2px solid ${fill}`],
        ['outline-offset', '2px'],
      ]),
      cssRule('.checkbox:disabled', [
        ['opacity', '0.5'],
        ['cursor', 'not-allowed'],
      ]),
    ].join('\n\n'),
    html: text
      ? `<label>\n  <input type="checkbox" class="checkbox" checked>\n  ${escapeHtml(text)}\n</label>`
      : '<input type="checkbox" class="checkbox" aria-label="…" checked>',
  }
}

export const examples = [
  {
    values: { size: 22, radius: 5, line: 2, speed: 120, label: 'Remember me' },
    output: {
      text: '.checkbox {\n  appearance: none;\n  display: inline-grid;\n  place-content: center;\n  box-sizing: border-box;\n  width: 22px;\n  height: 22px;\n  margin: 0 8px 0 0;\n  vertical-align: middle;\n  border: 2px solid #868e96;\n  border-radius: 5px;\n  cursor: pointer;\n  transition: background-color 120ms, border-color 120ms;\n}\n\n.checkbox::before {\n  content: "";\n  width: 13.2px;\n  height: 13.2px;\n  background: #ffffff;\n  clip-path: polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0, 43% 62%);\n  transform: scale(0);\n  transition: transform 120ms;\n}\n\n.checkbox:checked {\n  background: #1c7ed6;\n  border-color: #1c7ed6;\n}\n\n.checkbox:checked::before {\n  transform: scale(1);\n}\n\n.checkbox:focus-visible {\n  outline: 2px solid #1c7ed6;\n  outline-offset: 2px;\n}\n\n.checkbox:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}',
      html: '<label>\n  <input type="checkbox" class="checkbox" checked>\n  Remember me\n</label>',
    },
  },
  {
    values: {
      size: 32,
      radius: 16,
      color: '#2f9e44',
      mark: '#fff',
      border: '#000',
      line: 1.5,
      speed: 0,
      label: '',
    },
    output: {
      text: '.checkbox {\n  appearance: none;\n  display: inline-grid;\n  place-content: center;\n  box-sizing: border-box;\n  width: 32px;\n  height: 32px;\n  margin: 0 8px 0 0;\n  vertical-align: middle;\n  border: 1.5px solid #000000;\n  border-radius: 16px;\n  cursor: pointer;\n  transition: background-color 0ms, border-color 0ms;\n}\n\n.checkbox::before {\n  content: "";\n  width: 19.2px;\n  height: 19.2px;\n  background: #ffffff;\n  clip-path: polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0, 43% 62%);\n  transform: scale(0);\n  transition: transform 0ms;\n}\n\n.checkbox:checked {\n  background: #2f9e44;\n  border-color: #2f9e44;\n}\n\n.checkbox:checked::before {\n  transform: scale(1);\n}\n\n.checkbox:focus-visible {\n  outline: 2px solid #2f9e44;\n  outline-offset: 2px;\n}\n\n.checkbox:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}',
      html: '<input type="checkbox" class="checkbox" aria-label="…" checked>',
    },
  },
  {
    values: { label: 'Terms & "conditions"' },
    includes: {
      html: '<label>\n  <input type="checkbox" class="checkbox" checked>\n  Terms &amp; &quot;conditions&quot;\n</label>',
    },
  },
]

export const invalid = [
  { values: { color: 'blue' } },
  { values: { mark: '' } },
  { values: { border: 'gray' } },
]
