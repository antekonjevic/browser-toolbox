// A wheel of choices. The winner is drawn first; the wheel then turns to it.
import { svgNumber } from '#lib/markup/svg.js'

export const SAMPLE = 'Pizza\nTacos\nSushi\nBurgers\nSalad\nPasta'
export const MOST = 60
// How long the wheel turns, and how many full turns it makes on the way.
export const SPIN_MS = 4000
const TURNS = 5

const COLORS = [
  '#ffd6a5',
  '#fdffb6',
  '#caffbf',
  '#9bf6ff',
  '#a0c4ff',
  '#bdb2ff',
  '#ffc6ff',
  '#ffadad',
]

/** What keeps a list of entries from being a wheel, in words; '' when nothing does. */
export function wheelProblem(entries) {
  if (entries.length === 0) return 'Add at least one entry, one per line.'
  if (entries.length > MOST) {
    return `A wheel takes up to ${MOST} entries; the list has ${entries.length}.`
  }
  return ''
}

/** A point on the rim, `degrees` clockwise from the top. */
const rim = (degrees) => {
  const angle = (degrees * Math.PI) / 180
  return `${svgNumber(100 * Math.sin(angle))} ${svgNumber(-100 * Math.cos(angle))}`
}

const shorten = (label) => {
  const letters = Array.from(label)
  return letters.length > 16 ? `${letters.slice(0, 15).join('')}…` : label
}

/**
 * The slices of the wheel, clockwise from the top, in a drawing 200 units
 * across with its center at 0 0. `turn` is the angle that points the x axis
 * down the middle of the slice, for its label.
 */
export function slices(entries) {
  const count = entries.length
  const step = 360 / count
  return entries.map((entry, i) => ({
    label: shorten(entry),
    // Neighbors differ in color, also where the last slice meets the first.
    color: COLORS[i === count - 1 && i % COLORS.length === 0 && i > 0 ? 3 : i % COLORS.length],
    path:
      count === 1
        ? 'M0 -100A100 100 0 1 1 0 100A100 100 0 1 1 0 -100Z'
        : `M0 0L${rim(i * step)}A100 100 0 0 1 ${rim((i + 1) * step)}Z`,
    turn: svgNumber((i + 0.5) * step - 90),
  }))
}

/** The size of the labels: smaller on a crowded wheel. */
export const labelSize = (count) => (count <= 8 ? 9 : count <= 16 ? 7 : count <= 30 ? 5 : 3.5)

/**
 * Draws a winner and says how far the wheel has turned when it stops there:
 * on from where it stands, a few full turns, and then to a place inside the
 * winning slice, away from its edges.
 */
export function spin(count, rotation, random) {
  const winner = random.int(count)
  const inside = 0.1 + (0.8 * random.int(1000)) / 1000
  const stop = ((winner + inside) * 360) / count
  // In hundredths of a degree: finer than anyone sees, and short to write into the page.
  return {
    winner,
    rotation: (Math.ceil(rotation / 360) + TURNS + 1) * 360 - Math.round(stop * 100) / 100,
  }
}

/** The slice under the pointer at the top, for a wheel turned by `rotation` degrees. */
export const pointedAt = (rotation, count) =>
  Math.floor((((360 - (rotation % 360)) % 360) / 360) * count)

/** The text without its entry number `index` (empty lines are not entries). */
export function removeEntry(text, index) {
  let entry = -1
  return text
    .split('\n')
    .filter((line) => {
      if (line.trim() !== '') entry += 1
      return line.trim() === '' || entry !== index
    })
    .join('\n')
}
