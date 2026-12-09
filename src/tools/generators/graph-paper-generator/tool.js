import { graphPaperSvg, PAPER_SIZES } from '#lib/markup/graph-paper.js'
import { hexColor } from '#lib/markup/svg.js'

const PAPERS = [
  { value: 'a4', label: 'A4', css: 'A4' },
  { value: 'letter', label: 'US Letter', css: 'letter' },
  { value: 'a3', label: 'A3', css: 'A3' },
  { value: 'a5', label: 'A5', css: 'A5' },
  { value: 'legal', label: 'US Legal', css: 'legal' },
]

const PATTERNS = [
  { value: 'squares', label: 'Squares' },
  { value: 'dots', label: 'Dots' },
  { value: 'lines', label: 'Lines' },
  { value: 'isometric', label: 'Isometric' },
]

export const fields = [
  {
    id: 'pattern',
    type: 'segmented',
    label: 'Pattern',
    data: PATTERNS,
    default: 'squares',
    wide: true,
  },
  {
    id: 'paper',
    type: 'select',
    label: 'Paper',
    data: PAPERS.map(({ value, label }) => ({ value, label })),
    default: 'a4',
  },
  {
    id: 'orientation',
    type: 'segmented',
    label: 'Orientation',
    data: [
      { value: 'portrait', label: 'Portrait' },
      { value: 'landscape', label: 'Landscape' },
    ],
    default: 'portrait',
  },
  { id: 'spacing', type: 'number', label: 'Spacing in mm', min: 1, max: 50, default: 5 },
  { id: 'margin', type: 'number', label: 'Margin in mm', min: 0, max: 30, default: 10 },
  {
    id: 'heavyEvery',
    type: 'number',
    label: 'Heavier line every',
    description: 'For example 5 for every fifth line; 0 for none.',
    min: 0,
    max: 20,
    integer: true,
    default: 0,
    show: (values) => values.pattern === 'squares',
  },
  { id: 'color', type: 'color', label: 'Line color', default: '#8c9aa6' },
]

/** The sheet as SVG, sized in millimetres, with the page it is printed on. */
export function build({ pattern, paper, orientation, spacing, margin, heavyEvery, color }) {
  const [short, long] = PAPER_SIZES[paper]
  const [pageWidth, pageHeight] = orientation === 'landscape' ? [long, short] : [short, long]
  const svg = graphPaperSvg({
    width: pageWidth - margin * 2,
    // A millimetre less than fits, so that a printer's rounding never asks for a second page.
    height: pageHeight - margin * 2 - 1,
    pattern,
    spacing,
    heavyEvery: pattern === 'squares' ? heavyEvery : 0,
    color: hexColor(color, 'The line color'),
  })
  const { label, css } = PAPERS.find((item) => item.value === paper)
  return {
    svg,
    page: `${css} ${orientation}`,
    margin: `${margin}mm`,
    name: `graph-paper-${pattern}-${spacing}mm`,
    summary: `${PATTERNS.find((item) => item.value === pattern).label} of ${spacing} mm on ${label}, ${orientation}`,
  }
}

export const examples = [
  {
    values: { pattern: 'squares', spacing: 5, heavyEvery: 5 },
    includes: {
      page: 'A4 portrait',
      margin: '10mm',
      name: 'graph-paper-squares-5mm',
      summary: 'Squares of 5 mm on A4, portrait',
    },
  },
  {
    values: {
      pattern: 'dots',
      paper: 'letter',
      orientation: 'landscape',
      spacing: 7.5,
      margin: 12.7,
    },
    includes: { page: 'letter landscape', margin: '12.7mm', name: 'graph-paper-dots-7.5mm' },
  },
  {
    values: { pattern: 'isometric', paper: 'a5', spacing: 50, margin: 30, color: '#f00' },
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 149" width="88mm" height="149mm"><path d="M0.699 24.5V124.5M44 24.5V124.5M87.301 24.5V124.5M0.699 24.5L87.301 74.5M0.699 74.5L87.301 124.5M0.699 74.5L87.301 24.5M0.699 124.5L87.301 74.5" fill="none" stroke="#ff0000" stroke-width="0.15"/></svg>',
      page: 'A5 portrait',
      margin: '30mm',
      name: 'graph-paper-isometric-50mm',
      summary: 'Isometric of 50 mm on A5, portrait',
    },
  },
]

export const invalid = [{ values: { color: 'grey' } }]
