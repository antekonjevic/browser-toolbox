import { JSONPatch } from 'json-p3'
import { describe, expect, it } from 'vitest'
import { ToolError } from '../../lib/tool-error.js'
import {
  SAMPLE,
  compare,
  diffJson,
  jsonPatch,
  pathText,
  pointer,
  report,
  short,
  summary,
} from './tool.js'

describe('diffJson', () => {
  it('finds added, removed and changed members by path', () => {
    expect(compare(...SAMPLE)).toEqual([
      { op: 'replace', path: ['name'], before: 'Ada', after: 'Ada Lovelace' },
      { op: 'remove', path: ['age'], before: 36 },
      { op: 'add', path: ['languages', 2], after: 'it' },
      { op: 'add', path: ['address', 'zip'], after: 'W1' },
    ])
  })

  it('compares arrays by position and removes from the end', () => {
    expect(diffJson([1, 2, 3, 4], [1, 5])).toEqual([
      { op: 'replace', path: [1], before: 2, after: 5 },
      { op: 'remove', path: [3], before: 4 },
      { op: 'remove', path: [2], before: 3 },
    ])
  })

  it('replaces values that change type, and treats equal numbers as equal', () => {
    expect(diffJson({ a: [1] }, { a: { 0: 1 } })).toEqual([
      { op: 'replace', path: ['a'], before: [1], after: { 0: 1 } },
    ])
    expect(compare('{"n": 1.0, "s": null}', '{"n": 1, "s": null}')).toEqual([])
  })
})

describe('output', () => {
  const changes = compare(...SAMPLE)

  it('writes a readable report', () => {
    expect(report(changes)).toBe(
      '4 differences: 2 added, 1 removed, 1 changed.\n\n' +
        '~ $.name: "Ada" → "Ada Lovelace"\n- $.age: 36\n+ $.languages[2]: "it"\n+ $.address.zip: "W1"',
    )
    expect(report([])).toBe('No differences: the two documents are equal.')
    expect(summary([{ op: 'add' }])).toBe('1 difference: 1 added, 0 removed, 0 changed.')
  })

  it('writes paths and shortens long values', () => {
    expect(pathText(['a b', 0, '_x'])).toBe('$["a b"][0]._x')
    expect(pointer(['a/b', 'c~d', 1])).toBe('/a~1b/c~0d/1')
    expect(short('x'.repeat(100))).toBe(`"${'x'.repeat(78)}…`)
    expect(short([1])).toBe('[1]')
  })

  it('writes a JSON Patch that turns one document into the other', () => {
    const cases = [
      SAMPLE,
      ['[1, 2, 3, 4, {"a/b": 1}]', '[0, 2]'],
      ['{"x": {"~": [1]}, "y": 1}', '{"x": {"~": [1, {"z": null}]}, "w": [true]}'],
      ['{"a": 1}', '[1]'],
    ]
    for (const [left, right] of cases) {
      const patch = new JSONPatch(JSON.parse(jsonPatch(compare(left, right))))
      expect(patch.apply(JSON.parse(left))).toEqual(JSON.parse(right))
    }
  })

  it('names the side with bad JSON', () => {
    expect(() => compare('{', '{}')).toThrow(ToolError)
    expect(() => compare('{}', '[1,]')).toThrow(/^Changed JSON: Line 1, column/)
  })
})
