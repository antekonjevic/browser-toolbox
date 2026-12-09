import { describe, expect, it } from 'vitest'
import { foundList } from './extract.js'

const list = (items, options, key) =>
  foundList(items, { unique: false, sort: false, ...options }, 'Nothing.', key)

describe('foundList', () => {
  it('keeps the order and the repeats unless asked otherwise', () => {
    expect(list(['b', 'a', 'B', 'b'])).toEqual(['b', 'a', 'B', 'b'])
  })

  it('leaves out repeats, whatever their capitals, and keeps the first spelling', () => {
    expect(list(['b', 'a', 'B', 'b'], { unique: true })).toEqual(['b', 'a'])
  })

  it('takes a rule for what counts as the same item', () => {
    expect(list(['b', 'B', 'b'], { unique: true }, (item) => item)).toEqual(['b', 'B'])
  })

  it('sorts A to Z with numbers by value, without changing the list it was given', () => {
    const items = ['item 10', 'Item 2', 'apple']
    expect(list(items, { sort: true })).toEqual(['apple', 'Item 2', 'item 10'])
    expect(items).toEqual(['item 10', 'Item 2', 'apple'])
  })

  it('says so when nothing was found', () => {
    expect(() => list([])).toThrow('Nothing.')
    expect(() => list([])).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })
})
