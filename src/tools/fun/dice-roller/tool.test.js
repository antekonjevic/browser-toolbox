import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { build } from './tool.js'

describe('dice roller', () => {
  it('rolls every face of a die, and nothing else', () => {
    const { rolls, total } = build({ count: 100, sides: '6', modifier: 0 }, seededRandom(5))
    expect(new Set(rolls)).toEqual(new Set([1, 2, 3, 4, 5, 6]))
    expect(total).toBe(rolls.reduce((sum, roll) => sum + roll, 0))
  })
})
