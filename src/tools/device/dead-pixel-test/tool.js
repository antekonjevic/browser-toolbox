// The colors a dead pixel test fills the screen with, and how to move through them.

/** Each color with what shows up against it. */
export const COLORS = [
  { name: 'Black', value: '#000000', shows: 'Pixels stuck on: bright dots of any color' },
  { name: 'White', value: '#ffffff', shows: 'Dead pixels: black dots. Dirt and uneven light' },
  { name: 'Red', value: '#ff0000', shows: 'Red parts that are dead: dark or cyan dots' },
  { name: 'Green', value: '#00ff00', shows: 'Green parts that are dead: dark or magenta dots' },
  { name: 'Blue', value: '#0000ff', shows: 'Blue parts that are dead: dark or yellow dots' },
  { name: 'Gray', value: '#808080', shows: 'Stains, banding and patches of uneven light' },
]

const FORWARD = ['click', ' ', 'Enter', 'ArrowRight', 'ArrowDown']
const BACK = ['ArrowLeft', 'ArrowUp', 'Backspace']

/**
 * Where a key, or a click, leads from the color at `index`: the index of
 * another color, -1 for the end of the test, or null when it does nothing.
 */
export function step(index, key) {
  if (key === 'Escape') return -1
  if (FORWARD.includes(key)) return index + 1 < COLORS.length ? index + 1 : -1
  if (BACK.includes(key)) return Math.max(index - 1, 0)
  return null
}

/** What a screen reader is told about a color. */
export const announce = (index) =>
  `${COLORS[index].name}, color ${index + 1} of ${COLORS.length}. Space shows the next, Escape ends the test.`

export const examples = [
  { from: 0, key: 'click', to: 1 },
  { from: 0, key: ' ', to: 1 },
  { from: 2, key: 'Enter', to: 3 },
  { from: 2, key: 'ArrowRight', to: 3 },
  { from: 2, key: 'ArrowDown', to: 3 },
  { from: 5, key: 'ArrowRight', to: -1 },
  { from: 5, key: 'click', to: -1 },
  { from: 3, key: 'ArrowLeft', to: 2 },
  { from: 3, key: 'ArrowUp', to: 2 },
  { from: 3, key: 'Backspace', to: 2 },
  { from: 0, key: 'ArrowLeft', to: 0 },
  { from: 4, key: 'Escape', to: -1 },
  { from: 4, key: 'a', to: null },
  { from: 4, key: 'Tab', to: null },
]
