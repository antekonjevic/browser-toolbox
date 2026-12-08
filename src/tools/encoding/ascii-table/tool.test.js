import { describe, expect, it } from 'vitest'
import { ASCII_ROWS, filterRows } from './tool.js'

const codes = (query) => filterRows(ASCII_ROWS, query).map((row) => row.code)

describe('ASCII_ROWS', () => {
  it('has 128 characters in order', () => {
    expect(ASCII_ROWS).toHaveLength(128)
    expect(ASCII_ROWS.map((row) => row.code)).toEqual([...Array(128).keys()])
  })

  it.each([
    [
      0,
      {
        hex: '00',
        octal: '000',
        binary: '00000000',
        char: 'NUL',
        control: true,
        name: 'Null',
        escape: '\\0',
      },
    ],
    [
      10,
      {
        hex: '0A',
        octal: '012',
        binary: '00001010',
        char: 'LF',
        control: true,
        name: 'Line feed',
        escape: '\\n',
      },
    ],
    [
      32,
      {
        hex: '20',
        octal: '040',
        binary: '00100000',
        char: ' ',
        control: false,
        name: 'Space',
        escape: null,
      },
    ],
    [
      48,
      {
        hex: '30',
        octal: '060',
        binary: '00110000',
        char: '0',
        control: false,
        name: 'Digit zero',
        escape: null,
      },
    ],
    [
      65,
      {
        hex: '41',
        octal: '101',
        binary: '01000001',
        char: 'A',
        control: false,
        name: 'Capital letter A',
        escape: null,
      },
    ],
    [92, { char: '\\', name: 'Backslash (reverse solidus)' }],
    [122, { hex: '7A', char: 'z', name: 'Small letter z' }],
    [
      127,
      {
        hex: '7F',
        octal: '177',
        binary: '01111111',
        char: 'DEL',
        control: true,
        name: 'Delete',
        escape: null,
      },
    ],
  ])('row %i', (code, expected) => {
    expect(ASCII_ROWS[code]).toMatchObject({ code, ...expected })
  })

  it('names every character', () => {
    expect(ASCII_ROWS.every((row) => typeof row.name === 'string' && row.name !== '')).toBe(true)
  })
})

describe('filterRows', () => {
  it.each([
    ['', 128],
    ['   ', 128],
  ])('%j keeps every row', (query, count) => {
    expect(codes(query)).toHaveLength(count)
  })

  it.each([
    ['A', [65]],
    ['a', [97]],
    ['7', [7, 55]],
    ['65', [65, 101]],
    ['0x41', [65]],
    ['\\x41', [65]],
    ['%20', [32]],
    ['space', [8, 32]],
    ['7f', [127]],
    ['01000001', [65]],
    ['\\n', [10]],
    ['lf', [10]],
    ['LF', [10]],
    ['line feed', [10]],
    ['slash', [47, 92]],
    ['capital letter q', [81]],
    ['nothing like this', []],
  ])('%j finds %j', (query, expected) => {
    expect(codes(query)).toEqual(expected)
  })
})
