import { describe, expect, it } from 'vitest'
import { phpSerialize, phpUnserialize } from './php-serialize.js'
import { ToolError } from '#toolkit/tool-error.js'

// What PHP 8's serialize() wrote for each value (scratch script, PHP CLI).
const cases = [
  ['null', 'N;', null],
  ['true', 'b:1;', true],
  ['false', 'b:0;', false],
  ['int', 'i:-42;', -42],
  ['float', 'd:0.1;', 0.1],
  ['big float', 'd:1.0E+25;', 1e25],
  ['string', 's:14:"café "quoted"";', 'café "quoted"'],
  ['list', 'a:3:{i:0;i:1;i:1;s:3:"two";i:2;a:1:{i:0;i:3;}}', [1, 'two', [3]]],
  ['map', 'a:2:{s:1:"a";i:1;s:1:"b";a:1:{s:1:"x";N;}}', { a: 1, b: { x: null } }],
  ['int keys', 'a:2:{i:5;s:4:"five";i:7;s:5:"seven";}', { 5: 'five', 7: 'seven' }],
  ['empty', 'a:0:{}', []],
  [
    'object',
    'O:3:"Foo":3:{s:3:"pub";i:1;s:6:"\u0000*\u0000pro";s:1:"p";s:8:"\u0000Foo\u0000pri";a:2:{i:0;i:1;i:1;i:2;}}',
    { __class: 'Foo', pub: 1, pro: 'p', pri: [1, 2] },
  ],
  ['stdClass', 'O:8:"stdClass":1:{s:1:"k";s:1:"v";}', { __class: 'stdClass', k: 'v' }],
  ['enum', 'E:11:"Suit:Hearts";', { __enum: 'Suit:Hearts' }],
  [
    'reference',
    'a:2:{i:0;O:8:"stdClass":1:{s:4:"self";i:1;}i:1;r:2;}',
    [{ __class: 'stdClass', self: 1 }, { __reference: 2 }],
  ],
]
const plain = [
  'null',
  'true',
  'false',
  'int',
  'float',
  'big float',
  'string',
  'list',
  'map',
  'int keys',
  'empty',
]

describe('phpUnserialize', () => {
  it.each(cases)('reads %s', (_, serialized, value) => {
    expect(phpUnserialize(serialized)).toEqual(value)
  })

  it('reads the rest of the format', () => {
    expect(phpUnserialize('d:INF;')).toBe('INF')
    expect(phpUnserialize('i:9223372036854775807;')).toBe('9223372036854775807')
    expect(phpUnserialize('C:3:"Foo":5:{hello}')).toEqual({ __class: 'Foo', __data: 'hello' })
    expect(phpUnserialize('a:1:{i:1;R:1;}')).toEqual({ 1: { __reference: 1 } })
  })

  it.each([
    ['x:1;', 'unknown type “x” at byte 1'],
    ['', 'the text ends too early at byte 1'],
    ['a:1:{i:0;', 'the text ends too early'],
    ['b:2;', 'expected 0 or 1'],
    ['i:x;', 'expected a whole number'],
    ['d:;', 'expected a number'],
    ['s:9:"abc";', 'a string runs past the end'],
    ['s:x:"abc";', 'expected a length'],
    ['s:3:"abc"', 'expected “;”'],
    ['i:1', 'missing “;”'],
    ['N;N;', 'unexpected text after the value'],
    ['a:1:{i:0;i:1;', 'expected “}”'],
  ])('rejects %j', (text, message) => {
    expect(() => phpUnserialize(text)).toThrow(ToolError)
    expect(() => phpUnserialize(text)).toThrow(message)
  })
})

describe('phpSerialize', () => {
  it.each(cases.filter(([name]) => plain.includes(name)))(
    'writes %s as PHP does',
    (_, serialized, value) => {
      expect(phpSerialize(value)).toBe(serialized)
    },
  )
})
