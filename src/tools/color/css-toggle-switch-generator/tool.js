// A switch drawn over a real checkbox, so that it works as one.
import { cssNumber, cssRule, px } from '#lib/color/css.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { hexColor } from '#lib/markup/svg.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'CSS'
export const preview = { height: 160, htmlLabel: 'HTML' }

export const fields = [
  { id: 'width', type: 'number', label: 'Width', default: 48, min: 16, max: 400, suffix: 'px' },
  { id: 'height', type: 'number', label: 'Height', default: 28, min: 8, max: 200, suffix: 'px' },
  { id: 'off', type: 'color', label: 'Color when off', default: '#868e96' },
  { id: 'on', type: 'color', label: 'Color when on', default: '#1c7ed6' },
  { id: 'knob', type: 'color', label: 'Color of the knob', default: '#ffffff' },
  {
    id: 'gap',
    type: 'number',
    label: 'Space around the knob',
    default: 3,
    min: 0,
    max: 50,
    suffix: 'px',
  },
  {
    id: 'speed',
    type: 'number',
    label: 'Time to move',
    default: 150,
    min: 0,
    max: 5000,
    suffix: 'ms',
  },
  { id: 'label', type: 'text', label: 'Text beside it', default: 'Notifications' },
]

export function build({ width, height, off, on, knob, gap, speed, label }) {
  const size = height - 2 * gap
  if (size <= 0) throw new ToolError('The space around the knob leaves no room for the knob.')
  if (width < height) throw new ToolError('The switch must be at least as wide as it is high.')
  const lit = hexColor(on, 'The color when on')
  const time = `${cssNumber(speed)}ms`
  const text = label.trim()
  return {
    text: [
      cssRule('.switch', [
        ['position', 'relative'],
        ['display', 'inline-flex'],
        ['align-items', 'center'],
        ['gap', '8px'],
        ['cursor', 'pointer'],
      ]),
      // The checkbox stays in the page for keyboards and screen readers; it is only not seen.
      cssRule('.switch input', [
        ['position', 'absolute'],
        ['width', '1px'],
        ['height', '1px'],
        ['opacity', '0'],
      ]),
      cssRule('.switch-track', [
        ['position', 'relative'],
        ['flex', 'none'],
        ['width', px(width)],
        ['height', px(height)],
        ['border-radius', px(height / 2)],
        ['background', hexColor(off, 'The color when off')],
        ['transition', `background-color ${time}`],
      ]),
      cssRule('.switch-track::after', [
        ['content', '""'],
        ['position', 'absolute'],
        ['top', px(gap)],
        ['left', px(gap)],
        ['width', px(size)],
        ['height', px(size)],
        ['border-radius', '50%'],
        ['background', hexColor(knob, 'The color of the knob')],
        ['transition', `transform ${time}`],
      ]),
      cssRule('.switch input:checked + .switch-track', [['background', lit]]),
      cssRule('.switch input:checked + .switch-track::after', [
        ['transform', `translateX(${px(width - height)})`],
      ]),
      cssRule('.switch input:focus-visible + .switch-track', [
        ['outline', `2px solid ${lit}`],
        ['outline-offset', '2px'],
      ]),
      cssRule('.switch input:disabled + .switch-track', [['opacity', '0.5']]),
    ].join('\n\n'),
    html:
      '<label class="switch">\n  <input type="checkbox" role="switch">\n  <span class="switch-track"></span>' +
      `${text ? `\n  ${escapeHtml(text)}` : ''}\n</label>`,
  }
}

export const examples = [
  {
    values: { width: 48, height: 28, gap: 3, speed: 150, label: 'Notifications' },
    output: {
      text: '.switch {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  cursor: pointer;\n}\n\n.switch input {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  opacity: 0;\n}\n\n.switch-track {\n  position: relative;\n  flex: none;\n  width: 48px;\n  height: 28px;\n  border-radius: 14px;\n  background: #868e96;\n  transition: background-color 150ms;\n}\n\n.switch-track::after {\n  content: "";\n  position: absolute;\n  top: 3px;\n  left: 3px;\n  width: 22px;\n  height: 22px;\n  border-radius: 50%;\n  background: #ffffff;\n  transition: transform 150ms;\n}\n\n.switch input:checked + .switch-track {\n  background: #1c7ed6;\n}\n\n.switch input:checked + .switch-track::after {\n  transform: translateX(20px);\n}\n\n.switch input:focus-visible + .switch-track {\n  outline: 2px solid #1c7ed6;\n  outline-offset: 2px;\n}\n\n.switch input:disabled + .switch-track {\n  opacity: 0.5;\n}',
      html: '<label class="switch">\n  <input type="checkbox" role="switch">\n  <span class="switch-track"></span>\n  Notifications\n</label>',
    },
  },
  {
    values: {
      width: 64,
      height: 32,
      off: '#ced4da',
      on: '#2f9e44',
      knob: '#fff',
      gap: 0,
      speed: 0,
      label: ' ',
    },
    output: {
      text: '.switch {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  cursor: pointer;\n}\n\n.switch input {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  opacity: 0;\n}\n\n.switch-track {\n  position: relative;\n  flex: none;\n  width: 64px;\n  height: 32px;\n  border-radius: 16px;\n  background: #ced4da;\n  transition: background-color 0ms;\n}\n\n.switch-track::after {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 32px;\n  height: 32px;\n  border-radius: 50%;\n  background: #ffffff;\n  transition: transform 0ms;\n}\n\n.switch input:checked + .switch-track {\n  background: #2f9e44;\n}\n\n.switch input:checked + .switch-track::after {\n  transform: translateX(32px);\n}\n\n.switch input:focus-visible + .switch-track {\n  outline: 2px solid #2f9e44;\n  outline-offset: 2px;\n}\n\n.switch input:disabled + .switch-track {\n  opacity: 0.5;\n}',
      html: '<label class="switch">\n  <input type="checkbox" role="switch">\n  <span class="switch-track"></span>\n</label>',
    },
  },
  {
    values: { width: 40, height: 40, gap: 4.5, label: 'Wi-Fi & <Bluetooth>' },
    output: {
      text: '.switch {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  cursor: pointer;\n}\n\n.switch input {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  opacity: 0;\n}\n\n.switch-track {\n  position: relative;\n  flex: none;\n  width: 40px;\n  height: 40px;\n  border-radius: 20px;\n  background: #868e96;\n  transition: background-color 150ms;\n}\n\n.switch-track::after {\n  content: "";\n  position: absolute;\n  top: 4.5px;\n  left: 4.5px;\n  width: 31px;\n  height: 31px;\n  border-radius: 50%;\n  background: #ffffff;\n  transition: transform 150ms;\n}\n\n.switch input:checked + .switch-track {\n  background: #1c7ed6;\n}\n\n.switch input:checked + .switch-track::after {\n  transform: translateX(0);\n}\n\n.switch input:focus-visible + .switch-track {\n  outline: 2px solid #1c7ed6;\n  outline-offset: 2px;\n}\n\n.switch input:disabled + .switch-track {\n  opacity: 0.5;\n}',
      html: '<label class="switch">\n  <input type="checkbox" role="switch">\n  <span class="switch-track"></span>\n  Wi-Fi &amp; &lt;Bluetooth&gt;\n</label>',
    },
  },
]

export const invalid = [
  { values: { height: 20, gap: 10 } },
  { values: { width: 20, height: 28 } },
  { values: { off: 'gray' } },
  { values: { on: '' } },
  { values: { knob: 'white' } },
]
