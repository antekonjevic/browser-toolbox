// The grid behind the Markdown table generator: its limits, the changes its
// buttons make, and the table it writes.
import { parseCsv } from '#lib/data/csv.js'
import { markdownTable, squareRows } from '#lib/text/tables.js'

export const MOST_ROWS = 100
export const MOST_COLUMNS = 20

export const ALIGN_OPTIONS = [
  { value: 'none', label: 'Not set' },
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

export const PRETTY_FIELD = {
  id: 'pretty',
  type: 'switch',
  label: 'Line up the columns',
  default: true,
}

/** A grid of empty cells; the first row is the header. */
export const emptyGrid = (rows = 3, columns = 3) => ({
  cells: Array.from({ length: rows }, () => Array(columns).fill('')),
  align: Array(columns).fill('none'),
})

export const EXAMPLE = {
  cells: [
    ['Tool', 'Kind', 'Works offline'],
    ['Word counter', 'Text', 'Yes'],
    ['Stopwatch', 'Time', 'Yes'],
  ],
  align: ['left', 'left', 'center'],
}

export function setCell(grid, row, column, text) {
  const cells = grid.cells.map((cellsOfRow) => [...cellsOfRow])
  cells[row][column] = text
  return { ...grid, cells }
}

export const setAlign = (grid, column, align) => ({
  ...grid,
  align: grid.align.map((old, i) => (i === column ? align : old)),
})

/** The grid with as many rows and columns as asked for, within the limits; new cells are empty. */
export function resize(grid, rows, columns) {
  const height = Math.min(Math.max(rows, 1), MOST_ROWS)
  const width = Math.min(Math.max(columns, 1), MOST_COLUMNS)
  return {
    cells: Array.from({ length: height }, (_, row) =>
      Array.from({ length: width }, (_, column) => grid.cells[row]?.[column] ?? ''),
    ),
    align: Array.from({ length: width }, (_, column) => grid.align[column] ?? 'none'),
  }
}

export const addRow = (grid) => resize(grid, grid.cells.length + 1, grid.align.length)
export const removeRow = (grid) => resize(grid, grid.cells.length - 1, grid.align.length)
export const addColumn = (grid) => resize(grid, grid.cells.length, grid.align.length + 1)
export const removeColumn = (grid) => resize(grid, grid.cells.length, grid.align.length - 1)

/** Whether a pasted text is several cells: copied from a spreadsheet, it has tabs or lines. */
export const isCells = (text) => /[\t\n\r]/.test(text.trim())

/**
 * Cells copied from a spreadsheet (tabs between cells, a line for each row),
 * put into the grid from one cell on. The grid grows to hold them, up to its
 * limits; what does not fit is left out.
 */
export function pasteCells(grid, row, column, text) {
  const pasted = squareRows(parseCsv(text, { delimiter: '\t' }).rows)
  if (pasted.length === 0) return grid
  const grown = resize(
    grid,
    Math.max(grid.cells.length, row + pasted.length),
    Math.max(grid.align.length, column + pasted[0].length),
  )
  pasted.forEach((cells, down) =>
    cells.forEach((cell, across) => {
      if (grown.cells[row + down]?.[column + across] !== undefined) {
        grown.cells[row + down][column + across] = cell
      }
    }),
  )
  return grown
}

/** The table of a grid; nothing while every cell is empty. */
export function tableOf(grid, { pretty = true } = {}) {
  if (grid.cells.every((row) => row.every((cell) => cell.trim() === ''))) return ''
  return markdownTable(grid.cells, { align: grid.align, pretty })
}
