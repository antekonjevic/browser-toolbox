// A maze carved by a random walk that backs up when it is stuck (depth-first
// search). Every cell is reached once, so there are no loops and no closed rooms.
export const again = 'New maze'

export const fields = [
  { id: 'columns', type: 'number', label: 'Columns', default: 20, min: 2, max: 60, integer: true },
  { id: 'rows', type: 'number', label: 'Rows', default: 14, min: 2, max: 60, integer: true },
]

// The size of a cell and the white edge around the maze, in SVG units.
const CELL = 20
const EDGE = 10

/**
 * The passages of a maze: `right[cell]` is 1 where a cell is open to the one
 * on its right, `down[cell]` where it is open to the one below. Cells are
 * numbered row by row.
 */
export function carve(columns, rows, random) {
  const right = new Uint8Array(columns * rows)
  const down = new Uint8Array(columns * rows)
  const seen = new Uint8Array(columns * rows)
  const trail = [0]
  seen[0] = 1
  while (trail.length > 0) {
    const cell = trail.at(-1)
    const column = cell % columns
    const next = [
      column + 1 < columns && cell + 1,
      column > 0 && cell - 1,
      cell + columns < columns * rows && cell + columns,
      cell >= columns && cell - columns,
    ].filter((to) => to !== false && !seen[to])
    if (next.length === 0) {
      trail.pop()
      continue
    }
    const to = next[random.int(next.length)]
    // Up and down first: in a maze one column wide, the cell below is also the next one.
    if (to === cell + columns) down[cell] = 1
    else if (to === cell - columns) down[to] = 1
    else if (to === cell + 1) right[cell] = 1
    else right[to] = 1
    seen[to] = 1
    trail.push(to)
  }
  return { columns, rows, right, down }
}

/** The cells on the way from the first cell to the last, both included. */
export function solve({ columns, rows, right, down }) {
  const from = new Int32Array(columns * rows).fill(-1)
  const queue = [0]
  from[0] = 0
  for (const cell of queue) {
    const column = cell % columns
    const next = [
      column + 1 < columns && right[cell] && cell + 1,
      column > 0 && right[cell - 1] && cell - 1,
      cell + columns < columns * rows && down[cell] && cell + columns,
      cell >= columns && down[cell - columns] && cell - columns,
    ]
    for (const to of next) {
      if (to === false || to === 0 || from[to] !== -1) continue
      from[to] = cell
      queue.push(to)
    }
  }
  const way = [columns * rows - 1]
  while (way[0] !== 0) way.unshift(from[way[0]])
  return way
}

/** Walls that follow each other on one line are drawn as one stroke. */
function strokes(count, hasWall, draw) {
  let path = ''
  let start = null
  for (let i = 0; i <= count; i++) {
    const wall = i < count && hasWall(i)
    if (wall && start === null) start = i
    if (!wall && start !== null) {
      path += draw(EDGE + start * CELL, EDGE + i * CELL)
      start = null
    }
  }
  return path
}

/** The maze as an SVG document; with `way`, the solution is drawn in. */
export function mazeSvg(maze, way) {
  const { columns, rows, right, down } = maze
  const width = columns * CELL + EDGE * 2
  const height = rows * CELL + EDGE * 2
  let walls = ''
  for (let row = 0; row <= rows; row++) {
    const y = EDGE + row * CELL
    walls += strokes(
      columns,
      (column) =>
        row === 0
          ? column !== 0
          : row === rows
            ? column !== columns - 1
            : !down[(row - 1) * columns + column],
      (from, to) => `M${from} ${y}H${to}`,
    )
  }
  for (let column = 0; column <= columns; column++) {
    const x = EDGE + column * CELL
    walls += strokes(
      rows,
      (row) => column === 0 || column === columns || !right[row * columns + column - 1],
      (from, to) => `M${x} ${from}V${to}`,
    )
  }
  const center = (cell) =>
    `${EDGE + (cell % columns) * CELL + CELL / 2} ${EDGE + Math.floor(cell / columns) * CELL + CELL / 2}`
  const solution = way
    ? `<path d="M${EDGE + CELL / 2} 0L${way.map(center).join('L')}V${height}" fill="none" stroke="#d6336c" stroke-width="4" stroke-linejoin="round"/>`
    : ''
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="#fff"/>${solution}` +
    `<path d="${walls}" fill="none" stroke="#000" stroke-width="2" stroke-linecap="square"/></svg>`
  )
}

export function build({ columns, rows }, random) {
  const maze = carve(columns, rows, random)
  const way = solve(maze)
  return {
    svg: mazeSvg(maze),
    solved: mazeSvg(maze, way),
    name: `maze-${columns}x${rows}`,
    summary: `Maze of ${columns} by ${rows} cells`,
    steps: way.length,
    landscape: columns > rows,
  }
}

export const examples = [
  {
    values: { columns: 20, rows: 14 },
    seed: 1,
    includes: {
      name: 'maze-20x14',
      summary: 'Maze of 20 by 14 cells',
      steps: 147,
      landscape: true,
    },
  },
  {
    values: { columns: 3, rows: 2 },
    seed: 1,
    output: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60" width="80" height="60"><rect width="80" height="60" fill="#fff"/><path d="M30 10H70M10 50H50M10 10V50M30 10V30M50 30V50M70 10V50" fill="none" stroke="#000" stroke-width="2" stroke-linecap="square"/></svg>',
      solved:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60" width="80" height="60"><rect width="80" height="60" fill="#fff"/><path d="M20 0L20 20L20 40L40 40L40 20L60 20L60 40V60" fill="none" stroke="#d6336c" stroke-width="4" stroke-linejoin="round"/><path d="M30 10H70M10 50H50M10 10V50M30 10V30M50 30V50M70 10V50" fill="none" stroke="#000" stroke-width="2" stroke-linecap="square"/></svg>',
      name: 'maze-3x2',
      summary: 'Maze of 3 by 2 cells',
      steps: 6,
      landscape: true,
    },
  },
]
