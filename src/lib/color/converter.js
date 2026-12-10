// What the twelve color converters share: each is one way of reading a line
// and one way of writing it.
import { eachLine } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'
import {
  readHex,
  readHsl,
  readOklch,
  readRgb,
  writeHex,
  writeHsl,
  writeOklch,
  writeRgb,
} from './color.js'

const syntax = (sample, modern) => ({
  id: 'syntax',
  type: 'segmented',
  label: 'Write as',
  data: [
    { value: 'commas', label: sample },
    { value: 'spaces', label: modern },
  ],
  default: 'commas',
})

const FORMATS = {
  hex: {
    label: 'HEX colors',
    read: readHex,
    write: (color, { upper }) => writeHex(color, upper),
    options: [{ id: 'upper', type: 'switch', label: 'Capital letters', default: false }],
  },
  rgb: {
    label: 'RGB colors',
    read: readRgb,
    write: (color, options) => writeRgb(color, options.syntax === 'spaces'),
    options: [syntax('rgb(255, 136, 0)', 'rgb(255 136 0)')],
  },
  hsl: {
    label: 'HSL colors',
    read: readHsl,
    write: (color, options) => writeHsl(color, options.syntax === 'spaces'),
    options: [syntax('hsl(32, 100%, 50%)', 'hsl(32 100% 50%)')],
  },
  oklch: {
    label: 'OKLCH colors',
    read: readOklch,
    write: (color, { lightness }) => writeOklch(color, lightness === 'number'),
    options: [
      {
        id: 'lightness',
        type: 'segmented',
        label: 'Lightness as',
        data: [
          { value: 'percent', label: 'Percent (74.42%)' },
          { value: 'number', label: 'Number (0.7442)' },
        ],
        default: 'percent',
      },
    ],
  },
}

const MARK_FIELD = {
  id: 'mark',
  type: 'switch',
  label: 'Mark colors that sRGB cannot show',
  default: true,
}
const OUTSIDE = ' /* outside sRGB: the nearest color */'
// No way of writing a color comes near this many characters.
const LONGEST = 200
// A line of a list of colors, without the semicolon or comma that may end it.
const bare = (line) => line.replace(/[;,]$/, '').trim()

/**
 * The exports of a `transform` tool that converts colors from one way of
 * writing them to another, a color on each line: "hex", "rgb", "hsl" or
 * "oklch". `swatches` gives the colors of an output as #rrggbb, for showing.
 */
export function colorConverter(from, to) {
  const source = FORMATS[from]
  const target = FORMATS[to]
  return {
    inputLabel: source.label,
    outputLabel: target.label,
    // Only OKLCH reaches colors outside sRGB.
    options: from === 'oklch' ? [...target.options, MARK_FIELD] : target.options,
    run: (input, options) =>
      eachLine(input, (line) => {
        if (line.length > LONGEST) {
          throw new ToolError(
            `This line has ${line.length} characters, too many for a color. Write one color on each line.`,
          )
        }
        const color = source.read(bare(line))
        return target.write(color, options) + (color.outside && options.mark ? OUTSIDE : '')
      }),
    swatches: (output) =>
      output
        .split('\n')
        .filter((line) => line !== '')
        .map((line) => writeHex(target.read(line.replace(OUTSIDE, ''))))
        .slice(0, 60),
  }
}
