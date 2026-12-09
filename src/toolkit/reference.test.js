import { describe, expect, it } from 'vitest'
import { countLabel, filterEntries } from './reference.js'

const tool = {
  columns: [
    { id: 'code', label: 'Code' },
    { id: 'name', label: 'Name' },
  ],
  entries: [
    { code: 200, name: 'OK', group: 'Success' },
    { code: 404, name: 'Not Found', group: 'Client errors', keywords: 'missing page' },
    { code: 418, name: 'I’m a teapot', group: 'Client errors', note: 'not a column' },
    { code: 500, name: 'Crème brûlée' },
  ],
}
const codes = (query) => filterEntries(tool, query).map((entry) => entry.code)

describe('filterEntries', () => {
  it('keeps everything for an empty query', () => {
    expect(filterEntries(tool, '')).toBe(tool.entries)
    expect(filterEntries(tool, '   ')).toBe(tool.entries)
  })

  it('looks in every column, the group and the keywords', () => {
    expect(codes('404')).toEqual([404])
    expect(codes('teapot')).toEqual([418])
    expect(codes('client')).toEqual([404, 418])
    expect(codes('missing')).toEqual([404])
    expect(codes('not a column')).toEqual([])
  })

  it('needs every word, in any order, and ignores case and accents', () => {
    expect(codes('FOUND not')).toEqual([404])
    expect(codes('found 418')).toEqual([])
    expect(codes('creme brulee')).toEqual([500])
    expect(codes('4')).toEqual([404, 418])
  })
})

describe('countLabel', () => {
  it('says how many are shown', () => {
    expect(countLabel(63, 63, 'status codes')).toBe('All 63 status codes')
    expect(countLabel(5, 63, 'status codes')).toBe('5 of 63 status codes')
    expect(countLabel(0, 63, 'status codes')).toBe('0 of 63 status codes')
  })
})
