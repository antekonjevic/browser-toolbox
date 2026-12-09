import { code128 } from '#lib/barcode/code128.js'
import { code39, code39Text } from '#lib/barcode/code39.js'
import { linearBarcodeSvg } from '#lib/barcode/render.js'

export const fields = [
  {
    id: 'text',
    type: 'text',
    label: 'Text to encode',
    default: '',
    placeholder: 'ID-2026-000184',
    required: true,
    wide: true,
  },
  {
    id: 'type',
    type: 'segmented',
    label: 'Barcode type',
    data: [
      { value: 'code128', label: 'Code 128' },
      { value: 'code39', label: 'Code 39' },
    ],
    default: 'code128',
  },
  { id: 'showText', type: 'switch', label: 'Print the text under the bars', default: true },
]

/** The barcode as an SVG image, with the text as the barcode holds it. */
export function build({ text, type, showText }) {
  // Code 39 has capital letters only; the label shows what a scanner will read.
  const held = type === 'code39' ? code39Text(text) : text
  const modules = type === 'code39' ? code39(text) : code128(text)
  return { text: held, svg: linearBarcodeSvg(modules, { text: showText ? held : '' }) }
}

export const examples = [
  { values: { text: 'ID-2026-000184' }, includes: { text: 'ID-2026-000184' } },
  {
    values: { text: 'abc-123', type: 'code39', showText: false },
    includes: { text: 'ABC-123' },
  },
]

export const invalid = [
  { values: { text: 'café' } },
  { values: { text: 'under_score', type: 'code39' } },
]
