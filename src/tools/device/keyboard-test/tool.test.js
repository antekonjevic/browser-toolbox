import { describe as group, expect, it } from 'vitest'
import { BLOCKS, KNOWN, START, describe, examples, keyDown, keyUp, letGo, outputs } from './tool.js'

const after = (events) =>
  events.reduce((test, [what, event]) => {
    if (what === 'down') return keyDown(test, event)
    return what === 'up' ? keyUp(test, event) : letGo(test)
  }, START)

group('the keyboard test', () => {
  it.each(examples)('example $#', ({ events, output, text }) => {
    const result = describe(after(events))
    expect(result).toMatchObject(output)
    if (text) expect(result.text).toContain(text)
  })

  it('lists the keys that are still to be pressed', () => {
    expect(describe(START).text).toMatch(/^Not pressed yet \(104\): Escape, F1, F2, /)
    const pressed = KNOWN.reduce((test, code) => keyDown(test, { code, key: code }), START)
    expect(describe(pressed)).toMatchObject({
      tested: '104 of 104',
      held: 104,
      text: 'Every key that is drawn has been pressed.',
    })
  })

  it('keeps what it has seen when the keys are let go', () => {
    const test = letGo(after([['down', { code: 'KeyA', key: 'a' }]]))
    expect(test).toMatchObject({ held: [], seen: ['KeyA'], most: 1 })
    expect(START).toEqual({ held: [], seen: [], most: 0, last: null })
  })

  it('gives a value for every output', () => {
    const result = describe(START)
    for (const output of outputs) expect(result).toHaveProperty(output.id)
  })
})

group('the drawing of the keyboard', () => {
  it('has every key once', () => {
    expect(new Set(KNOWN).size).toBe(KNOWN.length)
    expect(KNOWN).toHaveLength(104)
    expect(KNOWN).toEqual(expect.arrayContaining(['F12', 'Digit0', 'KeyZ', 'Numpad0', 'ArrowUp']))
  })

  it('has rows of the same width in each block', () => {
    for (const block of BLOCKS) {
      const widths = block.rows.map((row) =>
        row.reduce((sum, item) => sum + (item.gap ?? item.width), 0),
      )
      expect(new Set(widths).size, block.name).toBe(1)
    }
  })
})
