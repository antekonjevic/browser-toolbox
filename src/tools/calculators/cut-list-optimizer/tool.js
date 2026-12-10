// Pieces to cut from lengths of stock (boards, pipes, bars), laid out so that
// as little stock as possible is used.
import { splitLines } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

const MOST_PIECES = 500

export const fields = [
  { id: 'stock', type: 'number', label: 'Length of a stock piece', default: 2400 },
  { id: 'kerf', type: 'number', label: 'Width of the cut (kerf)', default: 3, min: 0 },
  {
    id: 'pieces',
    type: 'textarea',
    label: 'Pieces to cut',
    description: 'A length on each line, then how many and a name if you like: 800 x 4 shelf',
    default: '1150 x 2 side\n800 x 4 shelf\n450 x 6 rail\n300 x 3',
    rows: 6,
    required: true,
  },
]

export const outputs = [
  { id: 'count', label: 'Stock pieces needed', decimals: 0 },
  { id: 'used', label: 'Stock used', decimals: 1, suffix: '%' },
  { id: 'offcuts', label: 'Offcuts in total', decimals: 3 },
  { id: 'cuts', label: 'Cuts to make', decimals: 0 },
  { id: 'verdict', label: 'How good the plan is', wide: true },
]

export const outputLabel = 'Cutting plan'

// A thousandth of the unit: sums of decimal lengths are compared and shown to that.
const round = (value) => Math.round(value * 1000) / 1000
const LINE = /^(\d+(?:\.\d+)?)\s*(?:[x\u{d7}*]\s*(\d+))?(?:\s+(.+))?$/iu

/** The pieces asked for, one entry for each piece, the longest first. */
function readPieces(text, stock) {
  const pieces = []
  splitLines(text).forEach((line, index) => {
    const trimmed = line.trim()
    if (trimmed === '') return
    const parts = LINE.exec(trimmed)
    const [length, count] = parts ? [Number(parts[1]), Number(parts[2] ?? 1)] : []
    if (!parts || length <= 0) {
      throw new ToolError(
        `Line ${index + 1}: write a length, then how many, such as 800 x 4. \u{201c}${line.trim()}\u{201d} is neither.`,
      )
    }
    if (length > stock) {
      throw new ToolError(
        `Line ${index + 1}: a piece of ${length} is longer than a stock piece (${stock}).`,
      )
    }
    if (pieces.length + count > MOST_PIECES) {
      throw new ToolError(`That is more than ${MOST_PIECES} pieces, the most this tool lays out.`)
    }
    for (let made = 0; made < count; made += 1) pieces.push({ length, name: parts[3] ?? '' })
  })
  if (pieces.length === 0) throw new ToolError('List at least one piece to cut.')
  // The longest first: the short ones then fill what is left over.
  return pieces.sort((a, b) => b.length - a.length)
}

/**
 * Puts each piece on the first stock piece with room for it, or on a new one.
 * `left` of a stock piece is what is still free after the cuts made so far; a
 * cut takes `kerf` after every piece.
 */
function layOut(pieces, stock, kerf) {
  const bars = []
  for (const piece of pieces) {
    let bar = bars.find((one) => one.left >= piece.length - 1e-9)
    if (!bar) {
      bar = { pieces: [], left: stock }
      bars.push(bar)
    }
    bar.pieces.push(piece)
    bar.left = round(bar.left - piece.length - kerf)
  }
  return bars
}

// How many placements the search may try before it settles for the plan it has.
const MOST_TRIES = 200_000

/**
 * Looks for a plan with fewer stock pieces than `most`, down to `fewest`, by
 * trying every placement that could matter. Returns `{ bars, proven }`: the
 * better plan if it found one, and whether no plan with fewer exists.
 */
function improve(pieces, stock, kerf, most, fewest) {
  let tries = 0
  // Counted with a cut after every piece, a stock piece holds its length and one cut more.
  const filled = pieces.reduce((sum, piece) => sum + piece.length + kerf, 0)
  const shortest = pieces.at(-1).length
  for (let target = fewest; target < most; target += 1) {
    const left = []
    const placed = []
    const rest = [0]
    for (let at = pieces.length - 1; at >= 0; at -= 1) rest.unshift(rest[0] + pieces[at].length)
    const place = (index) => {
      if (index === pieces.length) return true
      tries += 1
      if (tries > MOST_TRIES) return false
      // What is still to cut must fit in what is still free.
      const free = left.reduce((sum, room) => sum + Math.max(0, room), 0)
      if (rest[index] > free + (target - left.length) * stock + 1e-9) return false
      // A stock piece with no room for even the shortest piece is finished, and
      // what is left on it is lost. The plan can afford only so much of that.
      const lost = left.reduce((sum, room) => sum + (room < shortest - 1e-9 ? room + kerf : 0), 0)
      if (lost > target * (stock + kerf) - filled + 1e-9) return false
      const { length } = pieces[index]
      const tried = new Set()
      for (let bar = 0; bar <= left.length && bar < target; bar += 1) {
        const room = bar === left.length ? stock : left[bar]
        // Two stock pieces with the same room left are the same choice.
        if (room < length - 1e-9 || tried.has(room)) continue
        tried.add(room)
        left[bar] = round(room - length - kerf)
        placed[index] = bar
        if (place(index + 1)) return true
        if (bar === left.length - 1 && room === stock) left.pop()
        else left[bar] = room
      }
      return false
    }
    if (place(0)) {
      const bars = left.map(() => ({ pieces: [] }))
      pieces.forEach((piece, index) => bars[placed[index]].pieces.push(piece))
      // Every smaller number of stock pieces was tried in full before this one.
      return { bars, proven: true }
    }
    if (tries > MOST_TRIES) return { bars: null, proven: false }
  }
  return { bars: null, proven: true }
}

const number = (value) => String(round(value))

export function build({ stock, kerf, pieces: text }) {
  if (!(stock > 0)) throw new ToolError('Enter the length of a stock piece, above 0.')
  if (kerf < 0) throw new ToolError('The width of the cut cannot be negative.')
  const pieces = readPieces(text, stock)
  const quick = layOut(pieces, stock, kerf)
  // No plan can do with less stock than the pieces and the cuts between them
  // fill, nor with fewer stock pieces than there are pieces too long to share one.
  const filled = round(pieces.reduce((sum, piece) => sum + piece.length + kerf, 0))
  const alone = pieces.filter((piece) => piece.length > (stock - kerf) / 2).length
  const fewest = Math.max(Math.ceil(filled / (stock + kerf) - 1e-9), alone)
  const better = improve(pieces, stock, kerf, quick.length, fewest)
  const bars = better.bars ?? quick

  const layout = bars.map((bar) => {
    const cut = bar.pieces.reduce((sum, piece) => sum + piece.length, 0)
    // The last piece needs no cut after it when it ends where the stock ends.
    const offcut = round(Math.max(0, stock - cut - kerf * bar.pieces.length))
    const flush = round(cut + kerf * (bar.pieces.length - 1)) >= stock - 1e-9
    return { pieces: bar.pieces, offcut, cuts: bar.pieces.length - (flush ? 1 : 0) }
  })
  const length = pieces.reduce((sum, piece) => sum + piece.length, 0)

  // Stock pieces cut the same way are listed once, with how many.
  const groups = []
  for (const bar of layout) {
    const key = bar.pieces.map((piece) => `${piece.length} ${piece.name}`).join('|')
    const group = groups.find((one) => one.key === key)
    if (group) group.count += 1
    else groups.push({ key, count: 1, ...bar })
  }
  const lines = groups.map((group) => {
    const list = group.pieces
      .map((piece) => number(piece.length) + (piece.name ? ` ${piece.name}` : ''))
      .join(', ')
    return `${group.count} \u{d7} stock: ${list} (offcut ${number(group.offcut)})`
  })
  const count = layout.length
  return {
    count,
    used: (length / (count * stock)) * 100,
    offcuts: round(layout.reduce((sum, bar) => sum + bar.offcut, 0)),
    cuts: layout.reduce((sum, bar) => sum + bar.cuts, 0),
    verdict: better.proven
      ? 'The fewest stock pieces possible.'
      : `A good plan, but perhaps not the best: there are too many pieces to try every way. At least ${fewest} stock pieces are needed.`,
    text: lines.join('\n'),
    // For the drawing: each way of cutting, how often, and the stock's length.
    stock,
    groups: groups.map(({ count: times, pieces: cut, offcut }) => ({ times, pieces: cut, offcut })),
  }
}

export const examples = [
  {
    values: { stock: 2400, kerf: 3, pieces: '1150 x 2 side\n800 x 4 shelf\n450 x 6 rail\n300 x 3' },
    output: {
      count: 4,
      used: 94.79166666666666,
      offcuts: 455,
      cuts: 15,
      verdict: 'The fewest stock pieces possible.',
      text: '1 × stock: 1150 side, 1150 side (offcut 94)\n2 × stock: 800 shelf, 800 shelf, 450 rail, 300 (offcut 38)\n1 × stock: 450 rail, 450 rail, 450 rail, 450 rail, 300 (offcut 285)',
      stock: 2400,
      groups: [
        {
          times: 1,
          pieces: [
            { length: 1150, name: 'side' },
            { length: 1150, name: 'side' },
          ],
          offcut: 94,
        },
        {
          times: 2,
          pieces: [
            { length: 800, name: 'shelf' },
            { length: 800, name: 'shelf' },
            { length: 450, name: 'rail' },
            { length: 300, name: '' },
          ],
          offcut: 38,
        },
        {
          times: 1,
          pieces: [
            { length: 450, name: 'rail' },
            { length: 450, name: 'rail' },
            { length: 450, name: 'rail' },
            { length: 450, name: 'rail' },
            { length: 300, name: '' },
          ],
          offcut: 285,
        },
      ],
    },
  },
  {
    values: { stock: 2400, kerf: 0, pieces: '1200 x 2\n600 x 4' },
    output: {
      count: 2,
      used: 100,
      offcuts: 0,
      cuts: 4,
      verdict: 'The fewest stock pieces possible.',
      text: '1 × stock: 1200, 1200 (offcut 0)\n1 × stock: 600, 600, 600, 600 (offcut 0)',
      stock: 2400,
      groups: [
        {
          times: 1,
          pieces: [
            { length: 1200, name: '' },
            { length: 1200, name: '' },
          ],
          offcut: 0,
        },
        {
          times: 1,
          pieces: [
            { length: 600, name: '' },
            { length: 600, name: '' },
            { length: 600, name: '' },
            { length: 600, name: '' },
          ],
          offcut: 0,
        },
      ],
    },
  },
  {
    values: { stock: 2400, kerf: 3, pieces: '1200 x 2' },
    output: {
      count: 2,
      used: 50,
      offcuts: 2394,
      cuts: 2,
      verdict: 'The fewest stock pieces possible.',
      text: '2 × stock: 1200 (offcut 1197)',
      stock: 2400,
      groups: [{ times: 2, pieces: [{ length: 1200, name: '' }], offcut: 1197 }],
    },
  },
  {
    values: { stock: 100, kerf: 1.5, pieces: '45 x 5\n30*4\n12.5 \u{d7} 7 peg\n\n7.5' },
    output: {
      count: 5,
      used: 88,
      offcuts: 35.5,
      cuts: 17,
      verdict: 'The fewest stock pieces possible.',
      text: '2 × stock: 45, 45 (offcut 7)\n1 × stock: 45, 30, 12.5 peg, 7.5 (offcut 0)\n1 × stock: 30, 30, 30 (offcut 5.5)\n1 × stock: 12.5 peg, 12.5 peg, 12.5 peg, 12.5 peg, 12.5 peg, 12.5 peg (offcut 16)',
      stock: 100,
      groups: [
        {
          times: 2,
          pieces: [
            { length: 45, name: '' },
            { length: 45, name: '' },
          ],
          offcut: 7,
        },
        {
          times: 1,
          pieces: [
            { length: 45, name: '' },
            { length: 30, name: '' },
            { length: 12.5, name: 'peg' },
            { length: 7.5, name: '' },
          ],
          offcut: 0,
        },
        {
          times: 1,
          pieces: [
            { length: 30, name: '' },
            { length: 30, name: '' },
            { length: 30, name: '' },
          ],
          offcut: 5.5,
        },
        {
          times: 1,
          pieces: [
            { length: 12.5, name: 'peg' },
            { length: 12.5, name: 'peg' },
            { length: 12.5, name: 'peg' },
            { length: 12.5, name: 'peg' },
            { length: 12.5, name: 'peg' },
            { length: 12.5, name: 'peg' },
          ],
          offcut: 16,
        },
      ],
    },
  },
  {
    values: { stock: 10, kerf: 0, pieces: '6 x 3' },
    output: {
      count: 3,
      used: 60,
      offcuts: 12,
      cuts: 3,
      verdict: 'The fewest stock pieces possible.',
      text: '3 × stock: 6 (offcut 4)',
      stock: 10,
      groups: [{ times: 3, pieces: [{ length: 6, name: '' }], offcut: 4 }],
    },
  },
  // Filling the first stock piece with room takes four here; three are enough.
  {
    values: { stock: 100, kerf: 0, pieces: '44 x 2\n30 x 2\n26 x 2\n24 x 2\n15 x 2\n11 x 2' },
    output: {
      count: 3,
      used: 100,
      offcuts: 0,
      cuts: 9,
      verdict: 'The fewest stock pieces possible.',
      text: '2 × stock: 44, 30, 26 (offcut 0)\n1 × stock: 24, 24, 15, 15, 11, 11 (offcut 0)',
      stock: 100,
      groups: [
        {
          times: 2,
          pieces: [
            { length: 44, name: '' },
            { length: 30, name: '' },
            { length: 26, name: '' },
          ],
          offcut: 0,
        },
        {
          times: 1,
          pieces: [
            { length: 24, name: '' },
            { length: 24, name: '' },
            { length: 15, name: '' },
            { length: 15, name: '' },
            { length: 11, name: '' },
            { length: 11, name: '' },
          ],
          offcut: 0,
        },
      ],
    },
  },
  // Too many pieces to try every way within the limit.
  {
    values: {
      stock: 100,
      kerf: 2,
      pieces:
        '64\n63 x 4\n62\n58\n56\n45\n44\n43\n41\n40\n36 x 2\n35\n34\n33 x 3\n32\n29\n27\n23\n20 x 2\n16\n13\n12\n10\n7\n5',
    },
    includes: {
      count: 13,
      verdict:
        'A good plan, but perhaps not the best: there are too many pieces to try every way. At least 12 stock pieces are needed.',
    },
  },
]

export const invalid = [
  { values: { pieces: 'shelf' } },
  { values: { pieces: '7,5 x 2' } },
  { values: { pieces: '0 x 3' } },
  { values: { pieces: '3000' } },
  { values: { pieces: '1 x 501' } },
  { values: { pieces: '\n \n' } },
  { values: { stock: 0 } },
  { values: { stock: -5 } },
  { values: { kerf: -1 } },
]
