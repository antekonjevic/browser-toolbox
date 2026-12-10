import { describe, expect, it } from 'vitest'
import { countText, examples, moveInGrid, outputs } from './tool.js'

describe('moveInGrid', () => {
  it.each(examples)(
    '$key from $from goes to $to in 20 buttons, 8 to a row',
    ({ key, from, to }) => {
      expect(moveInGrid(key, from, 20, 8)).toBe(to)
    },
  )
})

describe('countText', () => {
  it('says how many emoji are shown', () => {
    expect(countText(1923, 1923)).toBe('1,923 emoji')
    expect(countText(1, 1923)).toBe('1 of 1,923 emoji')
    expect(countText(0, 1923)).toBe('0 of 1,923 emoji')
  })
})

describe('outputs', () => {
  it('names what is shown about an emoji', () => {
    expect(outputs.map((output) => output.id)).toEqual([
      'name',
      'codePoints',
      'html',
      'js',
      'css',
      'units',
      'bytes',
    ])
  })
})
