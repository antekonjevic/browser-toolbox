import { ean13, readGtin } from '#lib/barcode/ean.js'
import { retailBarcodeSvg } from '#lib/barcode/render.js'

export const fields = [
  {
    id: 'digits',
    type: 'text',
    label: '11 or 12 digits',
    default: '',
    placeholder: '03600029145',
    required: true,
    wide: true,
  },
]

/** The barcode as an SVG image, with the full number including its check digit. */
export function build({ digits }) {
  const number = readGtin(digits, 12, 'A UPC-A barcode')
  // A UPC-A is drawn as the EAN-13 with a 0 in front; its first and last digit sit outside the bars.
  return {
    number,
    svg: retailBarcodeSvg(ean13(`0${number}`), [
      number[0],
      number.slice(1, 6),
      number.slice(6, 11),
      number[11],
    ]),
  }
}

export const examples = [
  { values: { digits: '03600029145' }, includes: { number: '036000291452' } },
  { values: { digits: '725272730706' }, includes: { number: '725272730706' } },
]

export const invalid = [
  { values: { digits: '12345' } },
  { values: { digits: '036000291453' } },
  { values: { digits: 'not a number' } },
]
