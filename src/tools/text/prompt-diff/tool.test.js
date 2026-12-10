import { describe, expect, it } from 'vitest'
import { changeText, placeholdersOf } from './tool.js'

describe('placeholdersOf', () => {
  it('finds the three ways a placeholder is written, each once and in order', () => {
    expect(
      placeholdersOf('Dear {name}, your {{ plan.name }} ends on ${date}. Bye {name}.'),
    ).toEqual(['{name}', '{{plan.name}}', '${date}'])
    expect(placeholdersOf('{{a}} {{ a }} {{a }}')).toEqual(['{{a}}'])
  })

  it('leaves JSON, code and empty braces alone', () => {
    expect(placeholdersOf('Return {"ok": true} or {} or { name } or {1} or {a b}.')).toEqual([])
    expect(placeholdersOf('No braces here.')).toEqual([])
    // A brace that belongs to another notation is not a placeholder of its own.
    expect(placeholdersOf('${user.id} and {{x}}')).toEqual(['${user.id}', '{{x}}'])
    expect(placeholdersOf('{{{raw}}}')).toEqual(['{{raw}}'])
  })
})

describe('changeText', () => {
  it('writes a count before and after, and the change', () => {
    expect(changeText(120, 134)).toBe('120 \u{2192} 134 (+14)')
    expect(changeText(1500, 1200)).toBe('1,500 \u{2192} 1,200 (\u{2212}300)')
    expect(changeText(7, 7)).toBe('7 \u{2192} 7 (the same)')
    expect(changeText(0, 2500)).toBe('0 \u{2192} 2,500 (+2,500)')
  })
})
