// What the emoji picker shows about an emoji, and how the arrow keys move in its grid.

export const outputs = [
  { id: 'name', label: 'Name', wide: true },
  { id: 'codePoints', label: 'Code points', wide: true },
  { id: 'html', label: 'HTML', wide: true },
  { id: 'js', label: 'JavaScript', wide: true },
  { id: 'css', label: 'CSS', wide: true },
  { id: 'units', label: 'Length in JavaScript' },
  { id: 'bytes', label: 'Bytes in UTF-8' },
]

/**
 * Where a key moves the focus in a grid of `count` buttons, `columns` to a
 * row, from the button at `index`. A key that would leave the grid stays where
 * it is; a key that does not move gives null.
 */
export function moveInGrid(key, index, count, columns) {
  const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  if (!(key in steps)) return null
  const next = index + steps[key]
  return next >= 0 && next < count ? next : index
}

/** "1,923 emoji", "1 emoji of 1,923" */
export function countText(shown, total) {
  const all = total.toLocaleString('en-US')
  return shown === total ? `${all} emoji` : `${shown.toLocaleString('en-US')} of ${all} emoji`
}

export const examples = [
  { key: 'ArrowRight', from: 0, to: 1 },
  { key: 'ArrowDown', from: 3, to: 11 },
  { key: 'ArrowUp', from: 3, to: 3 },
  { key: 'ArrowLeft', from: 0, to: 0 },
  { key: 'ArrowDown', from: 18, to: 18 },
  { key: 'End', from: 3, to: 19 },
  { key: 'Home', from: 3, to: 0 },
  { key: 'Enter', from: 3, to: null },
]
