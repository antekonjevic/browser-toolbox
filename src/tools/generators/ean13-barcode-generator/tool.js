import { ean13, readGtin } from '#lib/barcode/ean.js'
import { retailBarcodeSvg } from '#lib/barcode/render.js'

export const fields = [
  {
    id: 'digits',
    type: 'text',
    label: '12 or 13 digits',
    default: '',
    placeholder: '590123412345',
    required: true,
    wide: true,
  },
]

/** The barcode as an SVG image, with the full number including its check digit. */
export function build({ digits }) {
  const number = readGtin(digits, 13, 'An EAN-13 barcode')
  return {
    number,
    svg: retailBarcodeSvg(ean13(number), [number[0], number.slice(1, 7), number.slice(7), '']),
  }
}

export const examples = [
  { values: { digits: '590123412345' }, includes: { number: '5901234123457' } },
  { values: { digits: '4006381333931' }, includes: { number: '4006381333931' } },
]

export const invalid = [
  { values: { digits: '12345' } },
  { values: { digits: '5901234123458' } },
  { values: { digits: 'not a number' } },
]
