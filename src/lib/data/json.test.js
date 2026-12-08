import { describe, expect, it } from 'vitest'
import {
  jsonKey,
  leafValue,
  lineColumn,
  parseJsonTree,
  printJson,
  readJson,
  treeValue,
} from './json.js'
import { seededRandom } from '#lib/crypto/random.js'
import { ToolError } from '#toolkit/tool-error.js'

const SAMPLE =
  '{"a": 1.0, "big": 12345678901234567890, "s": "caf\\u00e9", "list": [true, null, {}, []]}'

describe('parseJsonTree and printJson', () => {
  const { tree } = parseJsonTree(SAMPLE)

  it('keeps numbers and strings exactly as written', () => {
    expect(printJson(tree, 0)).toBe(
      '{"a":1.0,"big":12345678901234567890,"s":"caf\\u00e9","list":[true,null,{},[]]}',
    )
  })

  it('indents with 2 or 4 spaces or a tab', () => {
    expect(printJson(parseJsonTree('{"a":[1,{"b":2}],"c":{}}').tree, '2')).toBe(
      '{\n  "a": [\n    1,\n    {\n      "b": 2\n    }\n  ],\n  "c": {}\n}',
    )
    expect(printJson(parseJsonTree('[1]').tree, '4')).toBe('[\n    1\n]')
    expect(printJson(parseJsonTree('[1]').tree, 'tab')).toBe('[\n\t1\n]')
    expect(printJson(parseJsonTree(' "x" ').tree)).toBe('"x"')
  })

  it('reports repeated keys with their position', () => {
    const { duplicates } = parseJsonTree('{"a": 1,\n "b": {"a": 2},\n "a": 3}')
    expect(duplicates).toEqual([{ key: 'a', line: 3, column: 2 }])
  })

  it('accepts a byte order mark', () => {
    expect(readJson('﻿{"a":1}')).toEqual({ a: 1 })
  })
})

describe('readJson', () => {
  it('reads values like JSON.parse', () => {
    expect(readJson(SAMPLE)).toEqual(JSON.parse(SAMPLE))
    expect(readJson('"\\"\\\\\\/\\b\\f\\n\\r\\t"')).toBe('"\\/\b\f\n\r\t')
  })

  it('keeps "__proto__" as an ordinary key', () => {
    const value = readJson('{"__proto__": {"x": 1}}')
    expect(Object.getPrototypeOf(value)).toBe(Object.prototype)
    expect(Object.keys(value)).toEqual(['__proto__'])
  })

  // Random near-JSON text: whatever JSON.parse accepts, readJson accepts with
  // the same value; whatever it refuses, readJson refuses with a ToolError.
  it('agrees with JSON.parse on 5,000 random inputs', () => {
    const random = seededRandom(8)
    const pieces = [
      '{',
      '}',
      '[',
      ']',
      ',',
      ':',
      '"a"',
      '"b\\n"',
      '1',
      '-0.5e3',
      '01',
      'true',
      'nul',
      ' ',
      '\n',
      '"',
      '\\',
      "'",
      '1.',
      'x',
    ]
    for (let n = 0; n < 5000; n++) {
      const length = 1 + random.int(10)
      const text = Array.from({ length }, () => pieces[random.int(pieces.length)]).join('')
      let expected
      try {
        expected = { value: JSON.parse(text) }
      } catch {
        expected = null
      }
      if (expected) expect(readJson(text), text).toEqual(expected.value)
      else expect(() => readJson(text), text).toThrow(ToolError)
    }
  })
})

describe('errors', () => {
  it.each([
    ['', 'There is no JSON to read.'],
    ['{"a":1,}', 'Line 1, column 8: a trailing comma is not allowed before }.'],
    ['[1,2,]', 'Line 1, column 6: a trailing comma is not allowed before ].'],
    ['{a:1}', 'Line 1, column 2: expected a property name in double quotes, found “a”.'],
    ["{'a':1}", 'Line 1, column 2: property names need double quotes ("), not single quotes.'],
    ["['a']", 'Line 1, column 2: strings need double quotes ("), not single quotes.'],
    ['[01]', 'Line 1, column 2: numbers cannot start with 0 (write 7, not 07).'],
    ['[1.]', 'Line 1, column 2: a digit must follow the decimal point.'],
    ['[1e]', 'Line 1, column 2: a digit must follow the exponent e.'],
    ['[-]', 'Line 1, column 2: a minus sign must be followed by a digit.'],
    ['[+1]', 'Line 1, column 2: a number must start with a digit or a minus sign.'],
    ['{"a":1 "b":2}', 'Line 1, column 8: expected , or } after a property value, found “"”.'],
    ['{"a" 1}', 'Line 1, column 6: expected : after the property name, found “1”.'],
    ['[1 2]', 'Line 1, column 4: expected , or ] after an array item, found “2”.'],
    ['{\n  "a": [1', 'Line 2, column 10: the array that starts at line 2, column 8 is not closed.'],
    ['{"a": 1', 'Line 1, column 8: the object that starts at line 1, column 1 is not closed.'],
    ['{"a": 1,', 'Line 1, column 9: the object that starts at line 1, column 1 is not closed.'],
    ['"abc', 'Line 1, column 5: the string that starts at line 1, column 1 is not closed.'],
    ['"a\\x"', 'Line 1, column 3: “\\x” is not a JSON escape.'],
    ['"a\\', 'Line 1, column 3: “\\” is not a JSON escape.'],
    ['"a\\u12"', 'Line 1, column 3: \\u must be followed by four hex digits.'],
    [
      '"a\tb"',
      'Line 1, column 3: line breaks, tabs and other control characters must be escaped in strings (\\n, \\t).',
    ],
    ['// note\n1', 'Line 1, column 1: JSON has no comments.'],
    ['[1 /* x */]', 'Line 1, column 4: JSON has no comments.'],
    ['1 2', 'Line 1, column 3: unexpected text after the JSON value: “2”.'],
    [
      '1, 2',
      'Line 1, column 2: there is more after the first JSON value; wrap several values in [ ].',
    ],
    ['NaN', 'Line 1, column 1: NaN is not a JSON value; use null or a string.'],
    ['[Infinity]', 'Line 1, column 2: Infinity is not a JSON value; use null or a string.'],
    ['nul', 'Line 1, column 1: expected a value, found “nul”.'],
    ['[😀]', 'Line 1, column 2: expected a value, found “😀”.'],
    ['[', 'Line 1, column 2: expected a value, found the end of the text.'],
    ['[1,', 'Line 1, column 4: expected a value, found the end of the text.'],
    ['['.repeat(1002), 'Line 1, column 1002: the JSON is nested more than 1000 levels deep.'],
  ])('%j', (text, message) => {
    expect(() => readJson(text)).toThrow(ToolError)
    expect(() => readJson(text)).toThrow(message)
  })
})

describe('helpers', () => {
  it('lineColumn counts from 1', () => {
    expect(lineColumn('ab\ncd', 0)).toEqual({ line: 1, column: 1 })
    expect(lineColumn('ab\ncd', 4)).toEqual({ line: 2, column: 2 })
  })

  it('leafValue, treeValue and jsonKey', () => {
    expect(leafValue({ type: 'number', raw: '1e2' })).toBe(100)
    expect(leafValue({ type: 'string', value: 'x', raw: '"x"' })).toBe('x')
    expect(treeValue(parseJsonTree('[{"a":null}]').tree)).toEqual([{ a: null }])
    expect(jsonKey('a"b')).toEqual({ type: 'string', value: 'a"b', raw: '"a\\"b"' })
  })
})
