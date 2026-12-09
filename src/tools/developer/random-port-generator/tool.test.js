import { describe, expect, it } from 'vitest'
import { COMMON_PORTS, generate } from './tool.js'

/** A source of numbers that gives the listed ports of the registered range, in order. */
const giving = (...ports) => {
  const left = [...ports]
  return { int: () => left.shift() - 1024 }
}
const options = { count: 2, range: 'registered', skipKnown: true, sort: false }

describe('random port generator', () => {
  it('draws again when the port is the default of common software', () => {
    expect(generate(options, giving(8080, 5432, 4711, 3306, 2222))).toBe('4711\n2222')
  })

  it('keeps such a port when told to', () => {
    expect(generate({ ...options, skipKnown: false }, giving(8080, 5432))).toBe('8080\n5432')
  })

  it('does not give a port twice', () => {
    expect(generate(options, giving(4711, 4711, 2222))).toBe('4711\n2222')
  })

  it('lists only ports outside the well-known range', () => {
    for (const port of COMMON_PORTS) {
      expect(port).toBeGreaterThanOrEqual(1024)
      expect(port).toBeLessThanOrEqual(65535)
    }
  })
})
