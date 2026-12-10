// A blob: a box whose eight corner radii are drawn at random.
import { cssRule, px } from '#lib/color/css.js'
import { hexColor } from '#lib/markup/svg.js'

export const outputLabel = 'CSS'
export const preview = { height: 260 }
export const again = 'New shape'

export const fields = [
  { id: 'size', type: 'number', label: 'Size', default: 200, min: 10, max: 2000, suffix: 'px' },
  { id: 'color', type: 'color', label: 'Color', default: '#7048e8' },
  {
    id: 'wobble',
    type: 'number',
    label: 'How uneven the shape is',
    description: '0 is a circle.',
    default: 60,
    min: 0,
    max: 100,
    suffix: '%',
  },
]

export function build({ size, color, wobble }, random) {
  // Where each of the four sides is cut in two, in percent: the pieces are the
  // radii of the corners at their ends, so the outline never has a kink.
  const reach = Math.round((wobble / 100) * 40)
  const cuts = Array.from({ length: 4 }, () => 50 - reach + random.int(2 * reach + 1))
  const [top, right, bottom, left] = cuts
  const across = [top, 100 - top, 100 - bottom, bottom]
  const down = [left, right, 100 - right, 100 - left]
  const radii = (list) => list.map((value) => `${value}%`).join(' ')
  return {
    text: cssRule('.blob', [
      ['width', px(size)],
      ['height', px(size)],
      ['background', hexColor(color, 'The color')],
      ['border-radius', `${radii(across)} / ${radii(down)}`],
    ]),
    html: '<div class="blob"></div>',
    // A large blob is shown smaller, so that all of it can be seen.
    stage: `.blob { zoom: ${Math.min(1, 200 / size)}; }`,
  }
}

export const examples = [
  {
    values: { size: 200, color: '#7048e8', wobble: 60 },
    seed: 1,
    includes: {
      text: '.blob {\n  width: 200px;\n  height: 200px;\n  background: #7048e8;\n  border-radius: 37% 63% 66% 34% / 27% 36% 64% 73%;\n}',
    },
  },
  {
    values: { size: 120, color: '#f08c00', wobble: 100 },
    seed: 2,
    includes: {
      text: '.blob {\n  width: 120px;\n  height: 120px;\n  background: #f08c00;\n  border-radius: 52% 48% 73% 27% / 34% 55% 45% 66%;\n}',
    },
  },
  {
    values: { size: 400, wobble: 0 },
    seed: 3,
    includes: {
      text: '.blob {\n  width: 400px;\n  height: 400px;\n  background: #7048e8;\n  border-radius: 50% 50% 50% 50% / 50% 50% 50% 50%;\n}',
    },
  },
]

export const invalid = [{ values: { color: 'purple' } }]
