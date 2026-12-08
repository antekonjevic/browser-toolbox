import { describe, expect, it } from 'vitest'
import { parseCsv, readTable } from './csv.js'

describe('parseCsv', () => {
  it('reads plain and quoted fields', () => {
    expect(parseCsv('a,b,c\n1,"two, 2","say ""hi"""\n')).toEqual([
      ['a', 'b', 'c'],
      ['1', 'two, 2', 'say "hi"'],
    ])
  })

  it('keeps line breaks inside quotes and accepts CRLF', () => {
    expect(parseCsv('a,"x\ny"\r\nb,')).toEqual([
      ['a', 'x\ny'],
      ['b', ''],
    ])
  })
})

describe('readTable', () => {
  it('keys rows by the header', () => {
    expect(readTable('slug,title\nx,X\ny')).toEqual([
      { slug: 'x', title: 'X' },
      { slug: 'y', title: '' },
    ])
  })
})
