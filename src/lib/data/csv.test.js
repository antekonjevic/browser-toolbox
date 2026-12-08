import { describe, expect, it } from 'vitest'
import {
  checkWidths,
  columnIndex,
  csvToValues,
  detectDelimiter,
  headerNames,
  parseCsv,
  typedValue,
  valuesToRows,
  writeCsv,
} from './csv.js'
import { ToolError } from '#toolkit/tool-error.js'

// Expected rows from Python's csv module (strict mode), blank lines dropped.
const PYTHON = [
  [
    'a,b\n1,2\n',
    [
      ['a', 'b'],
      ['1', '2'],
    ],
  ],
  [
    'a,"b,c"\r\n"x""y",2',
    [
      ['a', 'b,c'],
      ['x"y', '2'],
    ],
  ],
  [
    'a;b;c\n1;2;3',
    [
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ],
  ],
  [
    '"multi\nline",2\n3,4',
    [
      ['multi\nline', '2'],
      ['3', '4'],
    ],
  ],
  [
    'a\tb\n"t\tx"\tz',
    [
      ['a', 'b'],
      ['t\tx', 'z'],
    ],
  ],
  [
    'x,,y\n,\n',
    [
      ['x', '', 'y'],
      ['', ''],
    ],
  ],
  [
    '"",a\n\n\nb,""',
    [
      ['', 'a'],
      ['b', ''],
    ],
  ],
  ['a"b,c', [['a"b', 'c']]],
]

describe('parseCsv', () => {
  it.each(PYTHON)('%j matches Python', (text, rows) => {
    expect(parseCsv(text).rows).toEqual(rows)
  })

  it('reads CR line endings, a byte order mark and a given delimiter', () => {
    expect(parseCsv('a,b\r1,2').rows).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
    expect(parseCsv('﻿a|b').rows).toEqual([['a', 'b']])
    expect(parseCsv('a;b,c', { delimiter: ',' })).toEqual({
      rows: [['a;b', 'c']],
      delimiter: ',',
      lines: [1],
    })
    expect(parseCsv('"a\r\nb\rc"\n2').rows).toEqual([['a\r\nb\rc'], ['2']])
    expect(parseCsv('').rows).toEqual([])
  })

  it.each([
    ['a,"b\nc', 'Line 1: a quoted field is never closed.'],
    ['x\ny,"open', 'Line 2: a quoted field is never closed.'],
    ['"a"b,c', 'Line 1: there is text after a closing quote.'],
    ['"two\nlines"x', 'Line 2: there is text after a closing quote.'],
  ])('rejects %j', (text, message) => {
    expect(() => parseCsv(text)).toThrow(ToolError)
    expect(() => parseCsv(text)).toThrow(message)
  })
})

describe('detectDelimiter', () => {
  it.each([
    ['a,b,c', ','],
    ['a;b;c,d', ';'],
    ['a\tb', '\t'],
    ['a|b|c', '|'],
    ['"a;b;c",d', ','],
    ['single', ','],
    ['a,b\nc;d;e;f', ','],
  ])('%j → %j', (text, delimiter) => {
    expect(detectDelimiter(text)).toBe(delimiter)
  })
})

describe('writeCsv', () => {
  it('quotes only what needs it', () => {
    expect(writeCsv([['a', 'b,c', 'say "hi"', 'x\ny', 'r\r', 'plain']])).toBe(
      'a,"b,c","say ""hi""","x\ny","r\r",plain',
    )
    expect(writeCsv([['a;b', 'c,d']], { delimiter: ';' })).toBe('"a;b";c,d')
  })

  it('round-trips with parseCsv', () => {
    const rows = [
      ['a', 'b,c', 'say "hi"'],
      ['x\ny', '', ' padded '],
    ]
    expect(parseCsv(writeCsv(rows)).rows).toEqual(rows)
  })
})

describe('helpers', () => {
  it('checkWidths', () => {
    expect(
      checkWidths([
        ['a', 'b'],
        ['1', '2'],
      ]),
    ).toBe(2)
    expect(checkWidths([])).toBe(0)
    expect(() => checkWidths([['a', 'b'], ['1']])).toThrow(
      'Row 2 has 1 fields, but the first row has 2.',
    )
  })

  it('headerNames', () => {
    expect(headerNames(['', 'a', 'a', ' ', 'a'])).toEqual(['column1', 'a', 'a_2', 'column4', 'a_3'])
  })

  it.each([
    ['', null],
    ['true', true],
    ['false', false],
    ['42', 42],
    ['-1.5e3', -1500],
    ['007', '007'],
    ['1e999', '1e999'],
    ['TRUE', 'TRUE'],
    ['text', 'text'],
  ])('typedValue(%j)', (text, value) => {
    expect(typedValue(text)).toEqual(value)
  })
})

describe('csvToValues', () => {
  it('reads records under a header, as text or typed', () => {
    expect(csvToValues('name,age\nAda,36\nAlan,')).toEqual([
      { name: 'Ada', age: '36' },
      { name: 'Alan', age: '' },
    ])
    expect(csvToValues('name,age\nAda,36\nAlan,', { types: true })).toEqual([
      { name: 'Ada', age: 36 },
      { name: 'Alan', age: null },
    ])
  })

  it('reads plain rows without a header', () => {
    expect(csvToValues('1;2\n3;4', { header: false, types: true })).toEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('rejects empty and ragged input', () => {
    expect(() => csvToValues('\n\n')).toThrow('There is no CSV to read.')
    expect(() => csvToValues('a,b\n1')).toThrow('Row 2 has 1 fields')
  })
})

describe('valuesToRows', () => {
  it('makes columns from every key, nested objects as dotted keys', () => {
    expect(
      valuesToRows([
        { name: 'Ada', address: { city: 'London' }, tags: ['x', 'y'] },
        { name: 'Alan', age: 41, extra: null, empty: {} },
      ]),
    ).toEqual([
      ['name', 'address.city', 'tags', 'age', 'extra', 'empty'],
      ['Ada', 'London', '["x","y"]', '', '', ''],
      ['Alan', '', '', '41', '', '{}'],
    ])
  })

  it('leaves out the header when asked, and takes arrays of arrays', () => {
    expect(valuesToRows([{ a: true }], { header: false })).toEqual([['true']])
    expect(
      valuesToRows([
        [1, 'a'],
        [null, { b: 1 }],
      ]),
    ).toEqual([
      ['1', 'a'],
      ['', '{"b":1}'],
    ])
  })

  it.each([
    [{ a: 1 }, 'CSV needs a list of rows'],
    [[], 'CSV needs a list of rows'],
    [[{ a: 1 }, [1]], 'CSV needs every row to be the same kind'],
    [[1, 2], 'CSV needs every row to be the same kind'],
  ])('rejects %j', (value, message) => {
    expect(() => valuesToRows(value)).toThrow(message)
  })
})

describe('parseCsv lines', () => {
  it('gives the line each row starts on', () => {
    expect(parseCsv('a\n\n"b\nc"\r\nd').lines).toEqual([1, 3, 5])
  })
})

describe('columnIndex', () => {
  it('finds columns by name, any case, or number', () => {
    expect(columnIndex('b', ['a', 'b'], 2)).toBe(1)
    expect(columnIndex(' B ', ['a', 'b'], 2)).toBe(1)
    expect(columnIndex('2', ['a', 'b'], 2)).toBe(1)
    expect(columnIndex('1', null, 3)).toBe(0)
  })

  it('names what is missing', () => {
    expect(() => columnIndex('0', null, 3)).toThrow(
      'There is no column 0. Enter a number from 1 to 3.',
    )
    expect(() => columnIndex('', ['a'], 1)).toThrow('Enter a column name or number.')
  })
})
