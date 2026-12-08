import { describe, expect, it } from 'vitest'
import {
  camelCase,
  merge,
  nameShapes,
  pascalCase,
  requireRootName,
  safeStart,
  shapeOf,
  singular,
  snakeCase,
  words,
} from './json-shape.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('shapeOf', () => {
  it('tells integers from other numbers by how they are written', () => {
    expect(shapeOf('[1, -2, 3]').items).toEqual({ kind: 'integer' })
    expect(shapeOf('[1, 1.0]').items).toEqual({ kind: 'number' })
    expect(shapeOf('[1e3]').items).toEqual({ kind: 'number' })
  })

  it('merges array items into one shape with optional and nullable fields', () => {
    expect(shapeOf('[{"a": 1, "b": null}, {"a": 2, "c": "x"}, {"a": 3, "b": true}]')).toEqual({
      kind: 'array',
      items: {
        kind: 'object',
        fields: [
          { key: 'a', shape: { kind: 'integer' }, optional: false },
          { key: 'b', shape: { kind: 'boolean', nullable: true }, optional: true },
          { key: 'c', shape: { kind: 'string' }, optional: true },
        ],
      },
    })
  })

  it('keeps different kinds as a union and repeated keys as one field', () => {
    expect(shapeOf('[1, "a", null, 2.5, [1], [null]]').items).toEqual({
      kind: 'union',
      options: [
        { kind: 'number' },
        { kind: 'string' },
        { kind: 'array', items: { kind: 'integer', nullable: true } },
      ],
      nullable: true,
    })
    expect(shapeOf('{"a": 1, "a": "x"}').fields).toEqual([
      {
        key: 'a',
        shape: { kind: 'union', options: [{ kind: 'integer' }, { kind: 'string' }] },
        optional: false,
      },
    ])
    expect(shapeOf('[[], null, [true]]').items).toEqual({
      kind: 'array',
      items: { kind: 'boolean' },
      nullable: true,
    })
  })
})

describe('merge', () => {
  it('handles empty, null and union shapes', () => {
    expect(merge({ kind: 'null' }, { kind: 'null' })).toEqual({ kind: 'null' })
    expect(merge({ kind: 'string' }, { kind: 'never' })).toEqual({ kind: 'string' })
    const union = { kind: 'union', options: [{ kind: 'string' }, { kind: 'boolean' }] }
    expect(merge(union, { kind: 'integer', nullable: true })).toEqual({
      kind: 'union',
      options: [{ kind: 'string' }, { kind: 'boolean' }, { kind: 'integer' }],
      nullable: true,
    })
  })
})

describe('names', () => {
  it('splits keys into words', () => {
    expect(words('firstName')).toEqual(['first', 'name'])
    expect(words('HTMLParser_v2-x')).toEqual(['html', 'parser', 'v2', 'x'])
    expect(pascalCase('first-name')).toBe('FirstName')
    expect(camelCase('first_name')).toBe('firstName')
    expect(camelCase('!!')).toBe('')
    expect(snakeCase('userID')).toBe('user_id')
    expect(safeStart('2fa', 'x')).toBe('_2fa')
    expect(safeStart('', 'x')).toBe('x')
  })

  it('guesses singulars', () => {
    expect(
      ['users', 'categories', 'boxes', 'statuses', 'address', 'data', 'ies'].map(singular),
    ).toEqual(['user', 'category', 'box', 'status', 'addressItem', 'dataItem', 'ie'])
  })

  it('names objects once, dependencies first, without clashes', () => {
    const shape = shapeOf(
      '{"user": {"user": {"a": 1}}, "root": {"b": 1}, "again": {"a": 2}, "2x": {}}',
    )
    const { root, objects, nameOf } = nameShapes(shape, 'my root')
    expect(root).toBe('MyRoot')
    expect(objects.map((o) => o.name)).toEqual(['User2', 'User', 'Root', '_2x', 'MyRoot'])
    expect(nameOf(shape.fields[2].shape)).toBe('User2')
  })

  it('names the items of nested arrays', () => {
    expect(
      nameShapes(shapeOf('{"rows": [[{"a": 1}]]}'), 'Root').objects.map((o) => o.name),
    ).toEqual(['RowItem', 'Root'])
  })

  it('names the items of a top-level array RootItem', () => {
    expect(nameShapes(shapeOf('[{"a": 1}]'), 'Root').objects.map((o) => o.name)).toEqual([
      'RootItem',
    ])
    expect(nameShapes(shapeOf('[1, {"a": 1}]'), '').objects.map((o) => o.name)).toEqual([
      'RootItem',
    ])
    expect(nameShapes(shapeOf('"x"'), 'Root').objects).toEqual([])
  })

  it('needs a root name with a letter', () => {
    expect(() => requireRootName('123')).toThrow(ToolError)
    expect(() => requireRootName('A')).not.toThrow()
  })
})
