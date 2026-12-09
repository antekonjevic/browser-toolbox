import { describe, expect, it } from 'vitest'
import { textWidth } from './tool.js'

describe('textWidth', () => {
  it('adds up the widths of the characters, scaled to the font size', () => {
    expect(textWidth('', 20)).toBe(0)
    expect(textWidth('W', 20)).toBeCloseTo(18.88)
    expect(textWidth('W', 10)).toBeCloseTo(9.44)
    expect(textWidth('Mm', 20)).toBeCloseTo(33.32)
  })

  it('takes a letter it has no width for as an average one', () => {
    expect(textWidth('\u{e9}', 20)).toBeCloseTo(11.12)
    expect(textWidth('\u{17e}\u{3b1}', 20)).toBeCloseTo(22.24)
  })

  it('takes Chinese, Japanese and Korean characters and emoji as square', () => {
    expect(textWidth('\u{65e5}\u{672c}', 20)).toBe(40)
    expect(textWidth('\u{1f600}', 14)).toBe(14)
  })
})
