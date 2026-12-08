import { describe, expect, it } from 'vitest'
import { parseJsonTree, printJson } from './json.js'
import { describeTree, flattenTree, sortTree, treeStats, unflattenTree } from './json-tools.js'
import { ToolError } from '#toolkit/tool-error.js'

const tree = (text) => parseJsonTree(text).tree
const apply = (fn, text, options) => printJson(fn(tree(text), options), 0)

describe('describeTree and treeStats', () => {
  it.each([
    ['{"a":1,"b":2}', 'an object with 2 keys', { depth: 1, values: 3 }],
    ['{"a":1}', 'an object with 1 key', { depth: 1, values: 2 }],
    ['[[1,[2]],3]', 'an array with 2 items', { depth: 3, values: 6 }],
    ['[]', 'an array with 0 items', { depth: 1, values: 1 }],
    ['"x"', 'a string', { depth: 0, values: 1 }],
    ['1.5', 'a number', { depth: 0, values: 1 }],
    ['null', 'null', { depth: 0, values: 1 }],
  ])('%s', (text, description, stats) => {
    expect(describeTree(tree(text))).toBe(description)
    expect(treeStats(tree(text))).toEqual(stats)
  })
})

describe('sortTree', () => {
  const text = '{"b":1,"a":{"z":1,"y":[{"d":1,"c":2}]},"B":0}'
  it('sorts every object by code point', () => {
    expect(apply(sortTree, text)).toBe('{"B":0,"a":{"y":[{"c":2,"d":1}],"z":1},"b":1}')
  })
  it('sorts Z to A, or only the top level', () => {
    expect(apply(sortTree, text, { descending: true, deep: false })).toBe(
      '{"b":1,"a":{"z":1,"y":[{"d":1,"c":2}]},"B":0}',
    )
    expect(apply(sortTree, '[{"b":1,"a":2}]', { deep: false })).toBe('[{"b":1,"a":2}]')
    expect(apply(sortTree, '[{"b":1,"a":2}]')).toBe('[{"a":2,"b":1}]')
    // Repeated keys keep their order.
    expect(apply(sortTree, '{"b":1,"a":2,"b":3,"a":4}')).toBe('{"a":2,"a":4,"b":1,"b":3}')
  })
})

describe('flattenTree and unflattenTree', () => {
  const nested = '{"a":{"b":1,"c":[1,{"d":2},[]]},"e":{},"x":{"y":3}}'
  it.each([
    [{}, '{"a.b":1,"a.c.0":1,"a.c.1.d":2,"a.c.2":[],"e":{},"x.y":3}'],
    [{ arrays: 'brackets' }, '{"a.b":1,"a.c[0]":1,"a.c[1].d":2,"a.c[2]":[],"e":{},"x.y":3}'],
    [{ separator: '/' }, '{"a/b":1,"a/c/0":1,"a/c/1/d":2,"a/c/2":[],"e":{},"x/y":3}'],
    [
      { separator: '_', arrays: 'brackets' },
      '{"a_b":1,"a_c[0]":1,"a_c[1]_d":2,"a_c[2]":[],"e":{},"x_y":3}',
    ],
  ])('%j: flattens and restores', (options, flat) => {
    expect(apply(flattenTree, nested, options)).toBe(flat)
    expect(apply(unflattenTree, flat, options)).toBe(nested)
  })

  it('handles arrays at the top and empty input', () => {
    expect(apply(flattenTree, '[[1,2],{"a":1}]', { arrays: 'brackets' })).toBe(
      '{"[0][0]":1,"[0][1]":2,"[1].a":1}',
    )
    expect(apply(unflattenTree, '{"[0][0]":1,"[0][1]":2,"[1].a":1}', { arrays: 'brackets' })).toBe(
      '[[1,2],{"a":1}]',
    )
    expect(apply(flattenTree, '[1]')).toBe('{"0":1}')
    expect(apply(flattenTree, '{}')).toBe('{}')
    expect(apply(flattenTree, '[]')).toBe('{}')
    expect(apply(unflattenTree, '{}')).toBe('{}')
  })

  it('keeps gaps and other keys as objects', () => {
    expect(apply(unflattenTree, '{"a.0":1,"a.2":2}')).toBe('{"a":{"0":1,"2":2}}')
    expect(apply(unflattenTree, '{"a.01":1}')).toBe('{"a":{"01":1}}')
    // With brackets, only [0] marks an array; a number after a dot is a key.
    expect(apply(unflattenTree, '{"a.0":1}', { arrays: 'brackets' })).toBe('{"a":{"0":1}}')
  })

  it.each([
    [flattenTree, '1', {}, 'Only an object or an array can be flattened; this is a number.'],
    [flattenTree, '{"a.b":1,"a":{"b":2}}', {}, 'Two values flatten to the same key, “a.b”.'],
    [
      unflattenTree,
      '[1]',
      {},
      'Only an object of paths can be unflattened; this is an array with 1 item.',
    ],
    [unflattenTree, '{"a":1,"a.b":2}', {}, '“a” has a value, so “a.b” cannot go inside it.'],
    [unflattenTree, '{"a.b":1,"a":2}', {}, '“a” has a value, so “a.b” cannot go inside it.'],
    [
      unflattenTree,
      '{"a[0]":1,"a[0]":2}',
      { arrays: 'brackets' },
      '“a[0]” and “a[0]” are the same path.',
    ],
  ])('%#: rejects conflicts', (fn, text, options, message) => {
    expect(() => fn(tree(text), options)).toThrow(ToolError)
    expect(() => fn(tree(text), options)).toThrow(message)
  })
})
