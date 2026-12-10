import { describe, expect, it } from 'vitest'
import {
  EMPTY,
  MOST,
  POOL,
  SAMPLE,
  addItems,
  countItems,
  listText,
  moveItem,
  placeName,
  removeItem,
  startOver,
} from './tool.js'

const fruit = addItems(EMPTY, SAMPLE)

describe('tier list maker', () => {
  it('adds items once each, from lines or with commas', () => {
    expect(fruit[POOL]).toEqual(['Apples', 'Bananas', 'Cherries', 'Grapes', 'Oranges', 'Pears'])
    const more = addItems(fruit, ' Kiwis ,Apples,,\nplums\n  \nKiwis')
    expect(more[POOL].slice(6)).toEqual(['Kiwis', 'plums'])
    expect(countItems(more)).toBe(8)
    // Nothing new: the list is the one it was.
    expect(addItems(fruit, 'Apples, ,')).toBe(fruit)
    expect(EMPTY[POOL]).toEqual([])
  })

  it('cuts very long names and stops at a full board', () => {
    const [long] = addItems(EMPTY, `${'👍'.repeat(39)} and more`)[POOL]
    expect(long).toBe('👍'.repeat(39))
    const full = addItems(EMPTY, Array.from({ length: 150 }, (_, i) => `item ${i}`).join())
    expect(countItems(full)).toBe(MOST)
    expect(addItems(full, 'one more')).toBe(full)
  })

  it('moves an item to the end of a tier, from wherever it is', () => {
    let list = moveItem(fruit, 'Cherries', 'S')
    list = moveItem(list, 'Apples', 'S')
    list = moveItem(list, 'Pears', 'F')
    expect(list.S).toEqual(['Cherries', 'Apples'])
    expect(list[POOL]).toEqual(['Bananas', 'Grapes', 'Oranges'])
    list = moveItem(list, 'Cherries', 'S')
    expect(list.S).toEqual(['Apples', 'Cherries'])
    list = moveItem(list, 'Apples', POOL)
    expect(list.S).toEqual(['Cherries'])
    expect(list[POOL]).toEqual(['Bananas', 'Grapes', 'Oranges', 'Apples'])
    expect(countItems(list)).toBe(6)
    expect(fruit.S).toEqual([])
  })

  it('writes the ranked tiers as text and leaves out the rest', () => {
    expect(listText(fruit)).toBe('')
    let list = moveItem(fruit, 'Cherries', 'S')
    list = moveItem(list, 'Grapes', 'S')
    list = moveItem(list, 'Bananas', 'C')
    expect(listText(list)).toBe('S: Cherries, Grapes\nC: Bananas')
    expect(placeName('S')).toBe('tier S')
    expect(placeName(POOL)).toBe('the unranked items')
  })

  it('deletes an item, and unranks everything to start over', () => {
    let list = moveItem(fruit, 'Pears', 'A')
    list = moveItem(list, 'Grapes', 'S')
    expect(countItems(removeItem(list, 'Pears'))).toBe(5)
    expect(removeItem(list, 'Pears').A).toEqual([])
    const again = startOver(list)
    expect(again[POOL]).toEqual(['Grapes', 'Pears', 'Apples', 'Bananas', 'Cherries', 'Oranges'])
    expect(listText(again)).toBe('')
  })
})
