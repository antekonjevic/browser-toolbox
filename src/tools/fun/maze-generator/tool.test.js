import { describe, expect, it } from 'vitest'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { build, carve, solve } from './tool.js'

/** How many cells can be reached from the first one. */
function reachable({ columns, rows, right, down }) {
  const seen = new Set([0])
  const queue = [0]
  for (const cell of queue) {
    const next = [
      cell % columns < columns - 1 && right[cell] && cell + 1,
      cell % columns > 0 && right[cell - 1] && cell - 1,
      cell + columns < columns * rows && down[cell] && cell + columns,
      cell >= columns && down[cell - columns] && cell - columns,
    ]
    for (const to of next) {
      if (to !== false && !seen.has(to)) {
        seen.add(to)
        queue.push(to)
      }
    }
  }
  return seen.size
}

describe('maze generator', () => {
  it.each([
    [2, 2],
    [7, 3],
    [1, 9],
    [60, 60],
  ])('carves a %i by %i maze without loops or closed rooms', (columns, rows) => {
    const maze = carve(columns, rows, cryptoRandom())
    const passages = [...maze.right, ...maze.down].filter(Boolean).length
    // A tree: every cell is reached, by one passage fewer than there are cells.
    expect(reachable(maze)).toBe(columns * rows)
    expect(passages).toBe(columns * rows - 1)
  })

  it('finds the way through, cell by neighboring cell', () => {
    const maze = carve(30, 20, seededRandom(4))
    const way = solve(maze)
    expect(way[0]).toBe(0)
    expect(way.at(-1)).toBe(599)
    expect(new Set(way).size).toBe(way.length)
    for (let i = 1; i < way.length; i++) {
      const [low, high] = [way[i - 1], way[i]].sort((a, b) => a - b)
      const open = high - low === 1 ? maze.right[low] : high - low === 30 && maze.down[low]
      expect(open, `step ${i}`).toBeTruthy()
    }
  })

  it('draws the same maze with and without the way through', () => {
    const { svg, solved, landscape } = build({ columns: 5, rows: 9 }, seededRandom(2))
    expect(solved.replace(/<path [^>]*#d6336c[^>]*>/, '')).toBe(svg)
    expect(svg).toContain('viewBox="0 0 120 200"')
    expect(landscape).toBe(false)
  })
})
