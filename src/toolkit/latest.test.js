import { describe, expect, it, vi } from 'vitest'
import { onlyLatest } from './latest.js'

describe('onlyLatest', () => {
  it('runs only the last call of a burst', async () => {
    const work = vi.fn(async (text) => text.toUpperCase())
    const run = onlyLatest(work, { pause: 5 })
    const results = await Promise.all([run('a'), run('ab'), run('abc')])
    expect(results).toEqual(['', '', 'ABC'])
    expect(work).toHaveBeenCalledTimes(1)
    expect(work).toHaveBeenCalledWith('abc')
  })

  it('runs calls that are made one after the other', async () => {
    const run = onlyLatest(async (n) => n * 2, { pause: 1, skipped: null })
    expect(await run(1)).toBe(2)
    expect(await run(2)).toBe(4)
    const [first, second] = await Promise.all([run(3), run(4)])
    expect(first).toBeNull()
    expect(second).toBe(8)
  })

  it('passes errors on', async () => {
    const run = onlyLatest(async () => {
      throw new Error('no')
    })
    await expect(run()).rejects.toThrow('no')
  })
})
