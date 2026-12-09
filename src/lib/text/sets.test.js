import { describe, expect, it } from 'vitest'
import { LIST_FIELDS, combineLists } from './sets.js'

const first = 'apple\nbanana\ncherry\napple'
const second = 'banana\n  date  \n\nCherry'
const combine = (kind, options) =>
  combineLists(kind, { first, second, ignoreCase: false, sort: false, ...options }).split('\n')

describe('combineLists', () => {
  it('gives every item once for a union', () => {
    expect(combine('union')).toEqual(['apple', 'banana', 'cherry', 'date', 'Cherry'])
  })

  it('gives the items in both lists for an intersection', () => {
    expect(combine('intersection')).toEqual(['banana'])
  })

  it('gives the items only the first list has for a difference', () => {
    expect(combine('difference')).toEqual(['apple', 'cherry'])
  })

  it('gives the items in exactly one list for a symmetric difference', () => {
    expect(combine('symmetric')).toEqual(['apple', 'cherry', 'date', 'Cherry'])
  })

  it('can treat capitals as the same, keeping the first spelling', () => {
    expect(combine('union', { ignoreCase: true })).toEqual(['apple', 'banana', 'cherry', 'date'])
    expect(combine('intersection', { ignoreCase: true })).toEqual(['banana', 'cherry'])
    expect(combine('symmetric', { ignoreCase: true })).toEqual(['apple', 'date'])
  })

  it('sorts the result on request', () => {
    expect(combine('union', { sort: true })).toEqual([
      'apple',
      'banana',
      'cherry',
      'Cherry',
      'date',
    ])
  })

  it('gives nothing when nothing qualifies', () => {
    expect(combineLists('intersection', { first: 'a', second: 'b' })).toBe('')
    expect(combineLists('union', { first: '', second: ' \n' })).toBe('')
  })
})

describe('LIST_FIELDS', () => {
  it('asks for two lists side by side', () => {
    expect(LIST_FIELDS.filter((field) => field.type === 'textarea')).toHaveLength(2)
    expect(LIST_FIELDS.every((field) => field.type !== 'textarea' || field.wide === false)).toBe(
      true,
    )
  })
})
