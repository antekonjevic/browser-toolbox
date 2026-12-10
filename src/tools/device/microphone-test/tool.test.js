import { describe as group, expect, it } from 'vitest'
import { START, describe, examples, listen, meter, outputs } from './tool.js'

const after = (heard) => heard.reduce(listen, START)

group('describe', () => {
  it.each(examples)('example $#', ({ heard, settings, label, output }) => {
    expect(describe(after(heard), settings, label)).toEqual(output)
  })

  it('has a value for every output, and no other', () => {
    const values = describe(START, {}, '')
    expect(Object.keys(values).sort()).toEqual(outputs.map(({ id }) => id).sort())
  })

  it('waits a second before it calls silence a muted microphone', () => {
    const quiet = (count) => after(Array.from({ length: count }, () => [0, 0, 0]))
    expect(describe(quiet(19), {}, '').verdict).toBe('Listening…')
    expect(describe(quiet(20), {}, '').verdict).toMatch(/^Only pure silence arrives/)
  })
})

group('listen', () => {
  it('keeps the loudest moment and what was heard once', () => {
    const test = after([
      [0.3, -0.3],
      [0.001, 0.001],
    ])
    expect(test.level).toBeCloseTo(0.001)
    expect(test.loudest).toBeCloseTo(0.3)
    expect(test).toMatchObject({ heard: true, clipped: false, readings: 2 })
  })

  it('draws the line for a sound at a hundredth of full scale', () => {
    expect(after([[0.0099, -0.0099]]).heard).toBe(false)
    expect(after([[0.01, -0.01]]).heard).toBe(true)
  })

  it('sees sound that is cut off, however short', () => {
    expect(after([[0, 0, 0, 0.98, 0, 0]]).clipped).toBe(false)
    const test = after([[0, 0, 0, -0.995, 0, 0], [0.1]])
    expect(test.clipped).toBe(true)
  })
})

group('meter', () => {
  it('fills with the level, and marks the loudest moment', () => {
    expect(meter(START)).toEqual({ now: 0, loudest: 0, text: 'Silence' })
    const test = after([[0.1, -0.1], [0.001]])
    expect(meter(test)).toEqual({ now: 0, loudest: 67, text: '\u{2212}60 dB' })
  })
})
