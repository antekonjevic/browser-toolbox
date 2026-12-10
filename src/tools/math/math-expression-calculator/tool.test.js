import { describe, expect, it } from 'vitest'
import { inputHint, run } from './tool.js'

const options = { angles: 'radians', show: 'result', separators: false }
const listed = (heading) =>
  inputHint
    .match(new RegExp(`${heading}: ([^.]+)\\.`))[1]
    .split(', ')
    .map((name) => name.split(' ')[0])

describe('the hint under the input', () => {
  it.each(listed('Functions'))('names a function that exists: %s', (name) => {
    const tries = [`${name}(1)`, `${name}(1, 1)`].map((line) => {
      try {
        return run(line, options)
      } catch {
        return null
      }
    })
    expect(tries.some((result) => result !== null)).toBe(true)
  })

  it.each(listed('Constants'))('names a constant that exists: %s', (name) => {
    expect(Number(run(name, options))).toBeGreaterThan(1)
  })

  it('gives examples that are true', () => {
    expect(run('200 + 10%\n20% of 50\n17 mod 5', options)).toBe('220\n10\n2')
    expect(run('# twice\nx = 5\nx + 1\nans * 2', { ...options, show: 'both' })).toContain('= 12')
  })
})
