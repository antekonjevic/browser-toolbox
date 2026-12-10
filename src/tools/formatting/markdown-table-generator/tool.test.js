import { describe, expect, it } from 'vitest'
import {
  EXAMPLE,
  MOST_COLUMNS,
  MOST_ROWS,
  addColumn,
  addRow,
  emptyGrid,
  isCells,
  pasteCells,
  removeColumn,
  removeRow,
  resize,
  setAlign,
  setCell,
  tableOf,
} from './tool.js'

describe('the grid of the Markdown table generator', () => {
  it('starts as three rows of three empty cells', () => {
    const grid = emptyGrid()
    expect(grid.cells).toEqual([
      ['', '', ''],
      ['', '', ''],
      ['', '', ''],
    ])
    expect(grid.align).toEqual(['none', 'none', 'none'])
    expect(tableOf(grid)).toBe('')
  })

  it('changes one cell or one alignment and leaves the grid it was given alone', () => {
    const grid = emptyGrid(2, 2)
    const typed = setCell(grid, 1, 0, 'x')
    expect(typed.cells).toEqual([
      ['', ''],
      ['x', ''],
    ])
    expect(grid.cells[1][0]).toBe('')
    expect(setAlign(typed, 1, 'right').align).toEqual(['none', 'right'])
    expect(typed.align).toEqual(['none', 'none'])
  })

  it('adds and removes rows and columns at the end, within its limits', () => {
    const grid = setCell(setAlign(emptyGrid(2, 2), 1, 'center'), 1, 1, 'kept')
    expect(addRow(grid).cells).toHaveLength(3)
    expect(addColumn(grid).align).toEqual(['none', 'center', 'none'])
    expect(removeRow(grid).cells).toEqual([['', '']])
    expect(removeColumn(grid).cells).toEqual([[''], ['']])
    expect(removeRow(removeRow(grid)).cells).toHaveLength(1)
    expect(removeColumn(removeColumn(grid)).align).toHaveLength(1)
    const full = resize(grid, 1000, 1000)
    expect(full.cells).toHaveLength(MOST_ROWS)
    expect(full.align).toHaveLength(MOST_COLUMNS)
    expect(full.cells[1][1]).toBe('kept')
    expect(addRow(full).cells).toHaveLength(MOST_ROWS)
    expect(addColumn(full).align).toHaveLength(MOST_COLUMNS)
  })

  it('tells cells copied from a spreadsheet from a plain word', () => {
    expect(isCells('a\tb')).toBe(true)
    expect(isCells('a\nb')).toBe(true)
    expect(isCells('one cell\n')).toBe(false)
    expect(isCells('one cell')).toBe(false)
  })

  it('puts pasted cells into the grid from a cell on, and grows to hold them', () => {
    const grid = pasteCells(emptyGrid(2, 2), 1, 1, 'a\tb\tc\n1\t"two\nlines"')
    expect(grid.cells).toEqual([
      ['', '', '', ''],
      ['', 'a', 'b', 'c'],
      ['', '1', 'two\nlines', ''],
    ])
    expect(grid.align).toHaveLength(4)
    expect(pasteCells(emptyGrid(1, 1), 0, 0, '\n\n').cells).toEqual([['']])
    // What does not fit is left out.
    const wide = pasteCells(emptyGrid(1, 1), 0, MOST_COLUMNS - 1, 'x\ty\nz')
    expect(wide.cells[0].at(-1)).toBe('x')
    expect(wide.cells[0]).toHaveLength(MOST_COLUMNS)
    expect(wide.cells[1].at(-1)).toBe('z')
  })

  it('writes the table, lined up or not', () => {
    expect(tableOf(EXAMPLE)).toBe(
      [
        '| Tool         | Kind | Works offline |',
        '| :----------- | :--- | :-----------: |',
        '| Word counter | Text |      Yes      |',
        '| Stopwatch    | Time |      Yes      |',
      ].join('\n'),
    )
    expect(tableOf(EXAMPLE, { pretty: false })).toBe(
      [
        '| Tool | Kind | Works offline |',
        '| :-- | :-- | :-: |',
        '| Word counter | Text | Yes |',
        '| Stopwatch | Time | Yes |',
      ].join('\n'),
    )
  })
})
