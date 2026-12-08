import { describe, expect, it } from 'vitest'
import { levenshtein } from './levenshtein.js'

describe('levenshtein', () => {
  it.each([
    ['', '', 0],
    ['abc', 'abc', 0],
    ['', 'abc', 3],
    ['abc', '', 3],
    ['kitten', 'sitting', 3],
    ['flaw', 'lawn', 2],
    ['base64-encod', 'base64-encode', 1],
    ['gumbo', 'gambol', 2],
  ])('distance between "%s" and "%s" is %i', (a, b, distance) => {
    expect(levenshtein(a, b)).toBe(distance)
    expect(levenshtein(b, a)).toBe(distance)
  })
})
