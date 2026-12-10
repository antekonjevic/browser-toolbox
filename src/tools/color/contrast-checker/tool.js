// The contrast of a text color on a background, measured the way WCAG 2 does.
import { over, readColor, readHex, writeHex } from '#lib/color/color.js'
import { NEEDS, contrastRatio, ratioText, reach } from '#lib/color/contrast.js'
import { cssRule } from '#lib/color/css.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'CSS'
export const preview = { height: 170 }

export const fields = [
  { id: 'text', type: 'color', label: 'Text color', default: '#868e96' },
  { id: 'background', type: 'color', label: 'Background color', default: '#ffffff' },
]

export const outputs = [
  { id: 'ratio', label: 'Contrast ratio' },
  { id: 'normal', label: 'Normal text' },
  { id: 'large', label: 'Large text' },
  { id: 'parts', label: 'Icons and controls' },
  { id: 'verdict', label: 'What it is enough for', wide: true },
  { id: 'advice', label: 'Nearest text color that passes AA', wide: true },
]

// The strongest level a ratio reaches, when AA needs `aa` and AAA needs `aaa`.
const level = (ratio, aa, aaa) => (ratio >= aaa ? 'AAA' : ratio >= aa ? 'AA' : 'Fail')

function verdict(ratio) {
  if (ratio >= NEEDS.aaa) return 'Any text, at level AA and at level AAA.'
  if (ratio >= NEEDS.aa) {
    return 'Any text at level AA, and large text at level AAA. Normal text needs 7:1 for AAA.'
  }
  if (ratio >= NEEDS.aaLarge) {
    return 'Large text (from 24px, or 18.66px when bold), icons and controls. Normal text needs 4.5:1.'
  }
  return 'Nothing: text, icons and controls all need at least 3:1.'
}

export function build({ text, background }) {
  const backdrop = readColor(background, 'The background color')
  if (backdrop.alpha < 1) {
    throw new ToolError(
      'The background must be a solid color: what shows through it is part of the contrast.',
    )
  }
  // A see-through text color is measured as it looks on the background, and
  // both colors as a screen shows them: in steps of 255.
  const [shown, behind] = [
    writeHex(over(readColor(text, 'The text color'), backdrop)),
    writeHex(backdrop),
  ]
  const color = readHex(shown)
  const ratio = contrastRatio(color, readHex(behind))
  const passing = ratio >= NEEDS.aa ? null : reach(color, readHex(behind), NEEDS.aa)
  return {
    ratio: ratioText(ratio),
    normal: level(ratio, NEEDS.aa, NEEDS.aaa),
    large: level(ratio, NEEDS.aaLarge, NEEDS.aaaLarge),
    parts: ratio >= NEEDS.parts ? 'Pass' : 'Fail',
    verdict: verdict(ratio),
    advice: passing
      ? `${passing}, at ${ratioText(contrastRatio(readHex(passing), readHex(behind)))}`
      : 'This one passes.',
    text: cssRule('.sample', [
      ['color', shown],
      ['background-color', behind],
    ]),
    stage: `body { background: ${behind}; } .sample p { margin: 0 0 8px; }`,
    html:
      '<div class="sample"><p style="font-size: 24px">Large text, 24 pixels</p>' +
      '<p>Normal text, 16 pixels: the quick brown fox jumps over the lazy dog.</p>' +
      '<p style="font-size: 18.66px; font-weight: bold">Bold text, 18.66 pixels</p></div>',
  }
}

export const examples = [
  {
    values: { text: '#868e96', background: '#ffffff' },
    includes: {
      ratio: '3.32:1',
      normal: 'Fail',
      large: 'AA',
      parts: 'Pass',
      verdict:
        'Large text (from 24px, or 18.66px when bold), icons and controls. Normal text needs 4.5:1.',
      advice: '#70777f, at 4.53:1',
      text: '.sample {\n  color: #868e96;\n  background-color: #ffffff;\n}',
    },
  },
  {
    values: { text: '#767676', background: '#ffffff' },
    includes: {
      ratio: '4.54:1',
      normal: 'AA',
      large: 'AAA',
      parts: 'Pass',
      verdict: 'Any text at level AA, and large text at level AAA. Normal text needs 7:1 for AAA.',
      advice: 'This one passes.',
      text: '.sample {\n  color: #767676;\n  background-color: #ffffff;\n}',
    },
  },
  {
    values: { text: '#495057', background: '#ffffff' },
    includes: {
      ratio: '8.17:1',
      normal: 'AAA',
      large: 'AAA',
      parts: 'Pass',
      verdict: 'Any text, at level AA and at level AAA.',
      advice: 'This one passes.',
      text: '.sample {\n  color: #495057;\n  background-color: #ffffff;\n}',
    },
  },
  {
    values: { text: '#1c7ed6', background: '#ffffff' },
    includes: {
      ratio: '4.19:1',
      normal: 'Fail',
      large: 'AA',
      parts: 'Pass',
      verdict:
        'Large text (from 24px, or 18.66px when bold), icons and controls. Normal text needs 4.5:1.',
      advice: '#1378d0, at 4.54:1',
      text: '.sample {\n  color: #1c7ed6;\n  background-color: #ffffff;\n}',
    },
  },
  {
    values: { text: '#ced4da', background: '#f1f3f5' },
    includes: {
      ratio: '1.34:1',
      normal: 'Fail',
      large: 'Fail',
      parts: 'Fail',
      verdict: 'Nothing: text, icons and controls all need at least 3:1.',
      advice: '#6a7075, at 4.50:1',
      text: '.sample {\n  color: #ced4da;\n  background-color: #f1f3f5;\n}',
    },
  },
  {
    values: { text: '#ffd43b', background: '#212529' },
    includes: {
      ratio: '10.82:1',
      normal: 'AAA',
      large: 'AAA',
      parts: 'Pass',
      verdict: 'Any text, at level AA and at level AAA.',
      advice: 'This one passes.',
      text: '.sample {\n  color: #ffd43b;\n  background-color: #212529;\n}',
    },
  },
  {
    values: { text: 'rgb(0 0 0 / 0.5)', background: 'hsl(0, 0%, 100%)' },
    includes: {
      ratio: '3.94:1',
      normal: 'Fail',
      large: 'AA',
      parts: 'Pass',
      verdict:
        'Large text (from 24px, or 18.66px when bold), icons and controls. Normal text needs 4.5:1.',
      advice: '#767676, at 4.54:1',
      text: '.sample {\n  color: #808080;\n  background-color: #ffffff;\n}',
    },
  },
  {
    values: { text: '#5c7cfa', background: '#343a40' },
    includes: {
      ratio: '3.13:1',
      normal: 'Fail',
      large: 'AA',
      parts: 'Pass',
      verdict:
        'Large text (from 24px, or 18.66px when bold), icons and controls. Normal text needs 4.5:1.',
      advice: '#7f9eff, at 4.51:1',
      text: '.sample {\n  color: #5c7cfa;\n  background-color: #343a40;\n}',
    },
  },
  {
    values: { text: '#808080', background: '#7a7a7a' },
    includes: {
      ratio: '1.08:1',
      normal: 'Fail',
      large: 'Fail',
      parts: 'Fail',
      verdict: 'Nothing: text, icons and controls all need at least 3:1.',
      advice: '#0d0d0d, at 4.52:1',
      text: '.sample {\n  color: #808080;\n  background-color: #7a7a7a;\n}',
    },
  },
]

export const invalid = [
  { values: { text: 'blue' } },
  { values: { background: '' } },
  { values: { background: '#ffffff80' } },
]
