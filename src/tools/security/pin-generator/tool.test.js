import { describe, expect, it } from 'vitest'
import { generate, isEasy } from './tool.js'

describe('isEasy', () => {
  it.each(['0000', '1111', '1234', '4321', '8901', '2109', '123456', '999'])(
    '%s is easy',
    (pin) => {
      expect(isEasy(pin)).toBe(true)
    },
  )

  it.each(['1357', '1122', '1243', '9990', '2580'])('%s is not', (pin) => {
    expect(isEasy(pin)).toBe(false)
  })
})

describe('generate', () => {
  // A source that gives 1, 1, 1, 1 and then counts up, so the first PIN is 1111.
  const scripted = () => {
    const digits = [1, 1, 1, 1, 2, 5, 8, 0]
    return { int: () => digits.shift() }
  }

  it('draws again when the PIN is easy', () => {
    expect(generate({ length: 4, count: 1, avoidEasy: true }, scripted())).toBe('2580')
    expect(generate({ length: 4, count: 1, avoidEasy: false }, scripted())).toBe('1111')
  })
})
