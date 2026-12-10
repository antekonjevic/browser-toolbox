import { describe as group, expect, it } from 'vitest'
import {
  BUTTONS,
  START,
  buttonDown,
  buttonUp,
  describe,
  examples,
  letGo,
  outputs,
  pointer,
  wheel,
} from './tool.js'

const steps = { down: buttonDown, up: buttonUp, wheel, pointer }
const after = (events) => events.reduce((test, [what, event]) => steps[what](test, event), START)

group('the mouse test', () => {
  it.each(examples)('example $#', ({ events, output }) => {
    expect(describe(after(events))).toMatchObject(output)
  })

  it('knows which buttons are held', () => {
    const test = after([
      ['down', { button: 0, time: 1 }],
      ['down', { button: 2, time: 2 }],
      ['down', { button: 2, time: 3 }],
    ])
    expect(test.held).toEqual([0, 2])
    expect(buttonUp(test, { button: 0 }).held).toEqual([2])
    expect(letGo(test)).toMatchObject({ held: [], clicks: [1, 0, 2, 0, 0] })
  })

  it('keeps the same test when nothing changes', () => {
    const test = pointer(START, 'mouse')
    expect(pointer(test, 'mouse')).toBe(test)
    expect(buttonDown(test, { button: 9, time: 1 })).toBe(test)
  })

  it('gives a value for every output', () => {
    const result = describe(START)
    expect(Object.keys(result).sort()).toEqual(outputs.map((output) => output.id).sort())
    expect(BUTTONS).toHaveLength(5)
  })
})
