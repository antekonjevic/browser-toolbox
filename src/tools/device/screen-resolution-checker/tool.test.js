import { describe as group, expect, it } from 'vitest'
import { describe, examples, hint, outputLabel, outputs } from './tool.js'

group('describe', () => {
  it.each(examples)('example $#', ({ reading, output }) => {
    expect(describe(reading)).toMatchObject(output)
  })

  it('gives a value for every output, and a text', () => {
    const result = describe(examples[0].reading)
    expect(Object.keys(result).sort()).toEqual(
      [...outputs.map((output) => output.id), 'text'].sort(),
    )
    expect(hint).toMatch(/Read from your browser/)
    expect(outputLabel).toBeTypeOf('string')
  })
})
