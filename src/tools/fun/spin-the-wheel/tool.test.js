import { describe, expect, it } from 'vitest'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { MOST, labelSize, pointedAt, removeEntry, slices, spin, wheelProblem } from './tool.js'

describe('spin the wheel', () => {
  it('stops with the drawn slice under the pointer, a few turns on', () => {
    const random = cryptoRandom()
    for (const count of [1, 2, 3, 7, 60]) {
      let rotation = 0
      const winners = new Set()
      for (let round = 0; round < 200; round++) {
        const drawn = spin(count, rotation, random)
        expect(pointedAt(drawn.rotation, count)).toBe(drawn.winner)
        expect(drawn.rotation - rotation).toBeGreaterThan(5 * 360)
        expect(drawn.rotation - rotation).toBeLessThan(7 * 360)
        rotation = drawn.rotation
        winners.add(drawn.winner)
      }
      // Every slice of a small wheel wins sooner or later.
      if (count <= 7) expect(winners.size).toBe(count)
    }
  })

  it('stops away from the lines between slices', () => {
    const random = seededRandom(3)
    for (let round = 0; round < 500; round++) {
      const { rotation } = spin(6, 0, random)
      const inSlice = ((360 - (rotation % 360)) % 60) / 60
      expect(inSlice).toBeGreaterThanOrEqual(0.0999)
      expect(inSlice).toBeLessThan(0.9)
    }
  })

  it('cuts the wheel into equal slices, clockwise from the top', () => {
    const four = slices(['North-east', 'South-east', 'South-west', 'North-west'])
    expect(four.map((slice) => slice.path)).toEqual([
      'M0 0L0 -100A100 100 0 0 1 100 0Z',
      'M0 0L100 0A100 100 0 0 1 0 100Z',
      'M0 0L0 100A100 100 0 0 1 -100 0Z',
      'M0 0L-100 0A100 100 0 0 1 0 -100Z',
    ])
    expect(four.map((slice) => slice.turn)).toEqual(['-45', '45', '135', '225'])
    expect(slices(['a', 'b'])[0].path).toBe('M0 0L0 -100A100 100 0 0 1 0 100Z')
    // One entry is the whole circle.
    expect(slices(['only'])).toEqual([
      {
        label: 'only',
        color: '#ffd6a5',
        path: 'M0 -100A100 100 0 1 1 0 100A100 100 0 1 1 0 -100Z',
        turn: '90',
      },
    ])
  })

  it('never gives two neighboring slices one color', () => {
    for (let count = 2; count <= MOST; count++) {
      const colors = slices(Array.from({ length: count }, (_, i) => `entry ${i}`)).map(
        (slice) => slice.color,
      )
      colors.forEach((color, i) =>
        expect(color, `${count} slices`).not.toBe(colors[(i + 1) % count]),
      )
    }
  })

  it('shortens long labels and shrinks them on a crowded wheel', () => {
    const [long, emoji] = slices(['The quick brown fox jumps', '👍'.repeat(16)])
    expect(long.label).toBe('The quick brown…')
    expect(emoji.label).toBe('👍'.repeat(16))
    expect([1, 8, 9, 16, 17, 30, 31, 60].map(labelSize)).toEqual([9, 9, 7, 7, 5, 5, 3.5, 3.5])
  })

  it('says why a list is not a wheel', () => {
    expect(wheelProblem([])).toBe('Add at least one entry, one per line.')
    expect(wheelProblem(['one'])).toBe('')
    expect(wheelProblem(Array(60).fill('x'))).toBe('')
    expect(wheelProblem(Array(61).fill('x'))).toBe(
      'A wheel takes up to 60 entries; the list has 61.',
    )
  })

  it('takes one entry off the list, counting only lines with something on them', () => {
    const text = 'Ann\n\n  Ben \nAnn\n\nCy'
    expect(removeEntry(text, 0)).toBe('\n  Ben \nAnn\n\nCy')
    expect(removeEntry(text, 1)).toBe('Ann\n\nAnn\n\nCy')
    expect(removeEntry(text, 2)).toBe('Ann\n\n  Ben \n\nCy')
    expect(removeEntry(text, 3)).toBe('Ann\n\n  Ben \nAnn\n')
  })
})
