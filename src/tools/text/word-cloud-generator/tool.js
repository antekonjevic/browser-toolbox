import { escapeXml } from '#lib/markup/escape.js'
import { svgNumber } from '#lib/markup/svg.js'
import { STOP_WORDS, words } from '#lib/text/english.js'
import { ranked, tally } from '#lib/text/frequency.js'
import { ToolError } from '#toolkit/tool-error.js'

// Words are placed at random: the button arranges them again.
export const again = 'Arrange again'

const PALETTES = {
  ocean: ['#0b7285', '#1864ab', '#364fc7', '#087f5b', '#5f3dc4'],
  sunset: ['#c92a2a', '#d9480f', '#a61e4d', '#b35c00', '#862e9c'],
  forest: ['#2b8a3e', '#5c940d', '#087f5b', '#7c5e10', '#37603b'],
  ink: ['#212529', '#495057', '#343a40'],
}

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
  { id: 'most', type: 'number', label: 'Most words shown', default: 60, min: 5, max: 150, step: 1 },
  {
    id: 'palette',
    type: 'select',
    label: 'Colors',
    data: [
      { value: 'ocean', label: 'Ocean (blues and greens)' },
      { value: 'sunset', label: 'Sunset (reds and oranges)' },
      { value: 'forest', label: 'Forest (greens and browns)' },
      { value: 'ink', label: 'Ink (dark grays)' },
    ],
    default: 'ocean',
  },
  {
    id: 'stopWords',
    type: 'switch',
    label: 'Leave out common English words (the, and, of…)',
    default: true,
  },
  { id: 'sideways', type: 'switch', label: 'Turn some words sideways', default: false },
]

// The room the words are arranged in; the picture is cut to what they use.
const [WIDTH, HEIGHT] = [900, 560]
const MARGIN = 6
// The words together cover about this share of the room.
const FILL = 0.4
const LARGEST = 150
const PADDING = 16

// The words are in lowercase, so only small letters need a width.
const NARROW = new Set("iljtfr1'-")
const WIDE = new Set('mw')

/**
 * About how wide a word is in a bold sans-serif font. The drawing tells the
 * browser this width, so words keep their place whatever font is installed.
 */
export function wordWidth(word, size) {
  let units = 0
  for (const char of word) {
    if (NARROW.has(char)) units += 0.34
    else if (WIDE.has(char)) units += 0.9
    // Chinese, Japanese and Korean characters fill a square.
    else if (char.codePointAt(0) > 0x2e7f) units += 1
    else units += 0.6
  }
  return units * size
}

const overlap = (a, b) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/**
 * Places the words, biggest first, each on the first free spot along a spiral
 * from the middle. A word that fits nowhere is left out; the sizes are
 * chosen so that this does not happen.
 */
function place(entries, random, sideways) {
  const placed = []
  entries.forEach((entry, order) => {
    const [long, short] = [wordWidth(entry.word, entry.size) + MARGIN, entry.size * 1.1]
    // One word in four stands on its side, if it is short enough to fit that way.
    const turned = sideways && order > 0 && long <= HEIGHT - 2 * MARGIN && random.int(4) === 0
    const [width, height] = turned ? [short, long] : [long, short]
    const start = (random.int(360) * Math.PI) / 180
    for (let step = 0; step < 900; step++) {
      const angle = start + step * 0.3
      const radius = step * 0.55
      // The spiral is stretched to the shape of the picture.
      const x = WIDTH / 2 + radius * Math.cos(angle) * (WIDTH / HEIGHT)
      const y = HEIGHT / 2 + radius * Math.sin(angle)
      const box = {
        left: x - width / 2,
        right: x + width / 2,
        top: y - height / 2,
        bottom: y + height / 2,
      }
      const inside =
        box.left >= MARGIN &&
        box.right <= WIDTH - MARGIN &&
        box.top >= MARGIN &&
        box.bottom <= HEIGHT - MARGIN
      if (!inside || placed.some((other) => overlap(other.box, box))) continue
      placed.push({ ...entry, x, y, turned, box })
      break
    }
  })
  return placed
}

export function build({ text, most, palette, stopWords, sideways }, random) {
  const counted = words(text).filter(
    (word) =>
      /\p{L}/u.test(word) && Array.from(word).length > 1 && !(stopWords && STOP_WORDS.has(word)),
  )
  const top = ranked(tally(counted)).slice(0, most)
  if (top.length === 0) {
    throw new ToolError(
      stopWords
        ? 'There are no words to draw. Add more text, or keep the common words.'
        : 'There are no words to draw. Add more text.',
    )
  }
  const [highest, lowest] = [top[0][1], top.at(-1)[1]]
  const colors = PALETTES[palette]
  // Sizes relative to the most used word, which is 1.
  const sized = top.map(([word, count]) => {
    const weight = highest === lowest ? 1 : (count - lowest) / (highest - lowest)
    return { word, relative: 0.2 + 0.8 * weight ** 0.7 }
  })
  // The scale at which the words fill their share of the room, as long as
  // the longest word still fits across it.
  const area = sized.reduce(
    (sum, { word, relative }) => sum + wordWidth(word, relative) * relative * 1.1,
    0,
  )
  const scale = Math.min(
    LARGEST,
    Math.sqrt((FILL * WIDTH * HEIGHT) / area),
    ...sized.map(({ word, relative }) => (WIDTH * 0.8) / wordWidth(word, relative)),
  )
  const entries = sized.map(({ word, relative }, i) => ({
    word,
    size: relative * scale,
    color: colors[i % colors.length],
  }))
  const placed = place(entries, random, sideways)
  // The picture is the part of the room the words use, with some air around it.
  const edge = (side, pick) => pick(...placed.map(({ box }) => box[side]))
  const [left, upper] = [edge('left', Math.min) - PADDING, edge('top', Math.min) - PADDING]
  const width = Math.round(edge('right', Math.max) + PADDING - left)
  const height = Math.round(edge('bottom', Math.max) + PADDING - upper)
  const drawn = placed.map(({ word, size, color, turned, ...middle }) => {
    const [x, y] = [svgNumber(middle.x - left), svgNumber(middle.y - upper)]
    const turn = turned ? ` transform="rotate(-90 ${x} ${y})"` : ''
    return `<text x="${x}" y="${y}" font-size="${svgNumber(size)}" fill="${color}" textLength="${svgNumber(wordWidth(word, size))}" lengthAdjust="spacingAndGlyphs" dominant-baseline="central"${turn}>${escapeXml(word)}</text>`
  })
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle">`,
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    ...drawn,
    '</svg>',
  ].join('')
  return {
    svg,
    width,
    height,
    placed: placed.length,
    summary: `${placed.length} ${placed.length === 1 ? 'word' : 'words'} drawn`,
    top: top
      .slice(0, 5)
      .map(([word]) => word)
      .join(', '),
  }
}

const SPEECH =
  'We choose to go to the moon. We choose to go to the moon in this decade and do the other things, not because they are easy, but because they are hard, because that goal will serve to organize and measure the best of our energies and skills, because that challenge is one that we are willing to accept, one we are unwilling to postpone, and one which we intend to win.'

export const examples = [
  {
    values: { text: SPEECH },
    seed: 1,
    note: 'A famous speech, without its common words',
    includes: { placed: 22, top: 'one, choose, go, moon, decade' },
  },
  {
    values: { text: SPEECH, stopWords: false, sideways: true, most: 12, palette: 'ink' },
    seed: 2,
    includes: { placed: 12, summary: '12 words drawn' },
  },
  {
    values: {
      text:
        'internationalization '.repeat(3) +
        'Supercalifragilisticexpialidocious-pneumonoultramicroscopic 東京 東京 map map',
      palette: 'sunset',
    },
    seed: 3,
    includes: { placed: 4 },
  },
  {
    values: { text: 'hello hello hello', palette: 'forest' },
    seed: 4,
    includes: { placed: 1, summary: '1 word drawn' },
  },
]

export const invalid = [
  { values: { text: 'the and of it' } },
  { values: { text: '1 2 3', stopWords: false } },
]
