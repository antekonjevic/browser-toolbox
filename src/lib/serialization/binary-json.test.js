import { describe, expect, it } from 'vitest'
import { bigValue, toJson } from './binary-json.js'

describe('toJson', () => {
  it('writes NaN and infinities as strings', () => {
    expect(JSON.parse(toJson({ a: NaN, b: Infinity, c: -Infinity, d: 1.5 }))).toEqual({
      a: 'NaN',
      b: 'Infinity',
      c: '-Infinity',
      d: 1.5,
    })
  })
})

describe('bigValue', () => {
  it('keeps safe integers as numbers and the rest as strings', () => {
    expect(bigValue(42n)).toBe(42)
    expect(bigValue(2n ** 63n)).toBe('9223372036854775808')
    expect(bigValue(-(2n ** 60n))).toBe('-1152921504606846976')
  })
})
