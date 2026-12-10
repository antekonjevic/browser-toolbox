import { describe, expect, it } from 'vitest'
import { runPattern } from './patterns.js'

describe('runPattern', () => {
  it('gives what the work returns', () => {
    expect(runPattern(() => 'a-b'.replace(/-/g, '+'))).toBe('a+b')
  })

  it('says so when the pattern is too large for the browser to run', () => {
    const huge = new RegExp('a'.repeat(300000))
    const run = () => runPattern(() => huge.test('a'))
    expect(run).toThrow('This regular expression is too long or too deeply nested to run.')
    expect(run).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })

  it('passes any other error on', () => {
    expect(() =>
      runPattern(() => {
        throw new RangeError('something else')
      }),
    ).toThrow(RangeError)
  })
})
