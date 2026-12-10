// How large an image prints at a resolution.
import { finite } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'width', type: 'number', label: 'Image width', default: 3000, min: 0, suffix: ' px' },
  { id: 'height', type: 'number', label: 'Image height', default: 2000, min: 0, suffix: ' px' },
  { id: 'dpi', type: 'number', label: 'Print resolution', default: 300, min: 1, suffix: ' DPI' },
]

export const outputs = [
  { id: 'widthIn', label: 'Print width', decimals: 2, suffix: ' in' },
  { id: 'heightIn', label: 'Print height', decimals: 2, suffix: ' in' },
  { id: 'widthCm', label: 'Print width, metric', decimals: 2, suffix: ' cm' },
  { id: 'heightCm', label: 'Print height, metric', decimals: 2, suffix: ' cm' },
  { id: 'megapixels', label: 'Megapixels', decimals: 2, suffix: ' MP' },
  { id: 'quality', label: 'At this resolution' },
]

/** What a print at this many dots per inch is good for. */
function quality(dpi) {
  if (dpi >= 300) return 'Sharp at reading distance'
  if (dpi >= 150) return 'Fine for posters and photos on a wall'
  return 'Only for viewing from a distance'
}

export function calculate({ width, height, dpi }) {
  if (dpi <= 0) throw new ToolError('Enter a print resolution above 0.')
  const widthIn = finite(width / dpi)
  const heightIn = finite(height / dpi)
  return {
    widthIn,
    heightIn,
    widthCm: widthIn * 2.54,
    heightCm: heightIn * 2.54,
    megapixels: finite(width * height) / 1e6,
    quality: quality(dpi),
  }
}

export const examples = [
  {
    values: { width: 3000, height: 2000, dpi: 300 },
    results: {
      widthIn: 10,
      heightIn: 6.666666666666667,
      widthCm: 25.4,
      heightCm: 16.933333333333334,
      megapixels: 6,
      quality: 'Sharp at reading distance',
    },
  },
  {
    values: { width: 6000, height: 4000, dpi: 150 },
    results: {
      widthIn: 40,
      heightIn: 26.666666666666668,
      widthCm: 101.6,
      heightCm: 67.73333333333333,
      megapixels: 24,
      quality: 'Fine for posters and photos on a wall',
    },
  },
  {
    values: { width: 1920, height: 1080, dpi: 72 },
    results: {
      widthIn: 26.666666666666668,
      heightIn: 15,
      widthCm: 67.73333333333333,
      heightCm: 38.1,
      megapixels: 2.0736,
      quality: 'Only for viewing from a distance',
    },
  },
  {
    values: { width: 2480, height: 3508, dpi: 300 },
    results: {
      widthIn: 8.266666666666667,
      heightIn: 11.693333333333333,
      widthCm: 20.997333333333337,
      heightCm: 29.701066666666666,
      megapixels: 8.69984,
      quality: 'Sharp at reading distance',
    },
  },
]

export const invalid = [{ values: { dpi: 0 } }, { values: { dpi: -300 } }]
