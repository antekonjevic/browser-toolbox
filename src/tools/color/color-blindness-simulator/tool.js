// A list of colors as people with a color vision deficiency see them.
import { readColorList, writeHex } from '#lib/color/color.js'
import { DEFICIENCIES, difference, simulate } from '#lib/color/vision.js'

export const outputLabel = 'As a table (tab-separated)'

export const fields = [
  {
    id: 'colors',
    type: 'textarea',
    label: 'Colors, one on each line',
    description: 'A name may follow a color: #e03131 Error. Up to 24 colors.',
    default: '#e03131 Red\n#2f9e44 Green\n#1971c2 Blue\n#f08c00 Orange\n#9c36b5 Purple',
    rows: 5,
    required: true,
  },
]

export const outputs = [{ id: 'alike', label: 'Colors that come out nearly alike', wide: true }]

const MOST = 24
// Closer than this in Oklab, two colors are hard to tell apart at a glance.
const ALIKE = 0.08

/** The pairs of colors that differ to most people and not with a deficiency. */
function alikePairs(list, seen) {
  const found = []
  for (const { value, label } of DEFICIENCIES) {
    const pairs = []
    for (let one = 0; one < list.length; one++) {
      for (let other = one + 1; other < list.length; other++) {
        const apart = difference(list[one].color, list[other].color) >= ALIKE
        const close = difference(seen[one][value], seen[other][value]) < ALIKE
        if (apart && close) pairs.push(`${list[one].name} and ${list[other].name}`)
      }
    }
    if (pairs.length > 0) found.push(`${label}: ${pairs.join(', ')}.`)
  }
  return found.length > 0 ? found.join(' ') : 'None of these colors.'
}

export function build({ colors }) {
  const list = readColorList(colors, MOST)
  const seen = list.map(({ color }) =>
    Object.fromEntries(DEFICIENCIES.map(({ value }) => [value, simulate(color, value)])),
  )
  const rows = list.map(({ color, name }, index) => ({
    name,
    normal: writeHex(color),
    ...Object.fromEntries(DEFICIENCIES.map(({ value }) => [value, writeHex(seen[index][value])])),
  }))
  const table = [
    ['Color', 'Normal', ...DEFICIENCIES.map(({ label }) => label)],
    ...rows.map((row) => [row.name, row.normal, ...DEFICIENCIES.map(({ value }) => row[value])]),
  ]
  return {
    alike: alikePairs(list, seen),
    rows,
    text: table.map((cells) => cells.join('\t')).join('\n'),
  }
}

export const examples = [
  {
    values: { colors: '#e03131 Red\n#2f9e44 Green\n#1971c2 Blue\n#f08c00 Orange\n#9c36b5 Purple' },
    includes: {
      alike:
        'Protanopia: Green and Orange. Deuteranopia: Red and Green, Blue and Purple. Tritanopia: Green and Blue. Achromatopsia: Red and Green, Red and Blue, Red and Purple, Blue and Purple.',
      text: 'Color\tNormal\tProtanopia\tDeuteranopia\tTritanopia\tAchromatopsia\nRed\t#e03131\t#685e2f\t#938429\t#f70034\t#767676\nGreen\t#2f9e44\t#a0903b\t#93874b\t#009a8a\t#8a8a8a\nBlue\t#1971c2\t#4877c5\t#2a68c0\t#008490\t#6f6f6f\nOrange\t#f08c00\t#ab9600\t#c3ad03\t#ff7477\t#a4a4a4\nPurple\t#9c36b5\t#005eb9\t#3e68b2\t#9c4e72\t#656565',
    },
  },
  {
    values: { colors: '#d9480f Rust\n#5c940d Moss\n\nrgb(28 126 214 / 0.5)' },
    output: {
      alike:
        'Deuteranopia: Rust and Moss. Tritanopia: Moss and #1c7ed680. Achromatopsia: Rust and Moss, Rust and #1c7ed680, Moss and #1c7ed680.',
      rows: [
        {
          name: 'Rust',
          normal: '#d9480f',
          protanopia: '#736500',
          deuteranopia: '#978600',
          tritanopia: '#ef133f',
          achromatopsia: '#7a7a7a',
        },
        {
          name: 'Moss',
          normal: '#5c940d',
          protanopia: '#9b8800',
          deuteranopia: '#938421',
          tritanopia: '#5e8d7d',
          achromatopsia: '#858585',
        },
        {
          name: '#1c7ed680',
          normal: '#1c7ed680',
          protanopia: '#5284d980',
          deuteranopia: '#3174d480',
          tritanopia: '#00939f80',
          achromatopsia: '#7c7c7c80',
        },
      ],
      text: 'Color\tNormal\tProtanopia\tDeuteranopia\tTritanopia\tAchromatopsia\nRust\t#d9480f\t#736500\t#978600\t#ef133f\t#7a7a7a\nMoss\t#5c940d\t#9b8800\t#938421\t#5e8d7d\t#858585\n#1c7ed680\t#1c7ed680\t#5284d980\t#3174d480\t#00939f80\t#7c7c7c80',
    },
  },
  {
    values: { colors: '#000\n#fff' },
    output: {
      alike: 'None of these colors.',
      rows: [
        {
          name: '#000000',
          normal: '#000000',
          protanopia: '#000000',
          deuteranopia: '#000000',
          tritanopia: '#000000',
          achromatopsia: '#000000',
        },
        {
          name: '#ffffff',
          normal: '#ffffff',
          protanopia: '#ffffff',
          deuteranopia: '#ffffff',
          tritanopia: '#ffffff',
          achromatopsia: '#ffffff',
        },
      ],
      text: 'Color\tNormal\tProtanopia\tDeuteranopia\tTritanopia\tAchromatopsia\n#000000\t#000000\t#000000\t#000000\t#000000\t#000000\n#ffffff\t#ffffff\t#ffffff\t#ffffff\t#ffffff\t#ffffff',
    },
  },
]

export const invalid = [
  { values: { colors: 'red' } },
  { values: { colors: ' ' } },
  { values: { colors: Array.from({ length: 25 }, () => '#123').join('\n') } },
]
