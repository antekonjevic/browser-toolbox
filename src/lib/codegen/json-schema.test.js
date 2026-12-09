import { describe, expect, it } from 'vitest'
import { readSchema, schemaToTypeScript, schemaToZod } from './json-schema.js'
import { schemaToOpenApi } from './json-schema-openapi.js'
import { ToolError } from '#toolkit/tool-error.js'

const json = (value) => JSON.stringify(value)
const ts = (schema, options) => schemaToTypeScript(json(schema), options)
const zod = (schema, options) => schemaToZod(json(schema), options)
const zodBody = (schema) =>
  zod(schema)
    .split('\n')
    .find((line) => line.startsWith('export const RootSchema'))
const openApi = (schema, options) =>
  JSON.parse(schemaToOpenApi(json(schema), { format: 'json', ...options })).components.schemas

const POST = {
  title: 'Blog post',
  description: 'A post.',
  type: 'object',
  required: ['id', 'author'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    title: { type: 'string', minLength: 1, maxLength: 9, description: 'Shown in lists' },
    status: { enum: ['draft', 'published'], default: 'draft' },
    rating: { type: ['number', 'null'], exclusiveMinimum: 0, maximum: 5 },
    tags: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 3 },
    author: { $ref: '#/$defs/author' },
    parent: { $ref: '#' },
    replies: { type: 'array', items: { $ref: '#/$defs/comment' } },
    'published-at': { type: 'string', format: 'date-time', deprecated: true, readOnly: true },
  },
  $defs: {
    author: {
      type: 'object',
      description: 'Who wrote it.\nSecond */ line.\n',
      properties: { name: { type: 'string' }, age: { type: 'integer', nullable: true } },
      required: ['name'],
    },
    comment: {
      type: 'object',
      properties: { replies: { type: 'array', items: { $ref: '#/$defs/comment' } } },
    },
  },
}

describe('readSchema', () => {
  it('names the root from the title, else from the option', () => {
    expect(readSchema('{"title": "blog post"}', 'x').root).toBe('BlogPost')
    expect(readSchema('{"title": "2 fast"}').root).toBe('_2Fast')
    expect(readSchema('{"title": "!!"}', 'my type').root).toBe('MyType')
    expect(readSchema('{"title": 5}').root).toBe('Root')
  })

  it('names definitions without clashes', () => {
    const { defs } = readSchema(
      json({
        title: 'Item',
        $defs: { item: {}, 'my-thing': true, '!': {} },
        definitions: { item: {}, 5: false },
      }),
    )
    expect(defs.map((def) => def.name)).toEqual(['Item2', 'MyThing', 'Definition', '_5', 'Item3'])
  })

  it('finds what a $ref points at', () => {
    const { target } = readSchema(
      json({ $defs: { 'a/b': {}, 'c d': {} }, properties: { x: { type: 'string' }, y: 5 } }),
    )
    expect(target('#')).toEqual({ name: 'Root' })
    expect(target('#/')).toEqual({ name: 'Root' })
    expect(target('#/$defs/a~1b')).toEqual({ name: 'AB' })
    expect(target('#/$defs/c%20d')).toEqual({ name: 'CD' })
    expect(target('#/properties/x')).toEqual({ schema: { type: 'string' } })
    expect(target('#/properties/y')).toBeNull()
    expect(target('#/properties/x/type/0')).toBeNull()
    expect(target('#/properties/zz')).toBeNull()
    expect(target('#/$defs/100%')).toBeNull()
    expect(target('other.json#/a')).toBeNull()
    expect(target(5)).toBeNull()
  })

  it.each([
    ['[1]', 'A JSON Schema is a JSON object'],
    ['true', 'A JSON Schema is a JSON object'],
    ['{"$defs": {"a": 5}}', 'Every schema must be an object, true or false, but one is 5.'],
    ['{', 'Line 1'],
  ])('rejects %s', (text, message) => {
    expect(() => readSchema(text)).toThrow(ToolError)
    expect(() => readSchema(text)).toThrow(message)
  })

  it('needs a usable name', () => {
    expect(() => readSchema('{}', '123')).toThrow('Enter a root type name')
  })
})

describe('schemaToTypeScript', () => {
  it('writes interfaces for objects and aliases for the rest', () => {
    expect(ts(POST)).toBe(`/** A post. */
export interface BlogPost {
  id: number;
  /** Shown in lists */
  title?: string;
  status?: "draft" | "published";
  rating?: number | null;
  tags?: string[];
  author: Author;
  parent?: BlogPost;
  replies?: Comment[];
  /** @deprecated */
  readonly "published-at"?: string;
}

/**
 * Who wrote it.
 * Second *\\/ line.
 *
 */
export interface Author {
  name: string;
  age?: number | null;
}

export interface Comment {
  replies?: Comment[];
}`)
  })

  it.each([
    [{}, 'unknown'],
    [{ type: 'string' }, 'string'],
    [{ type: 'integer' }, 'number'],
    [{ type: 'boolean' }, 'boolean'],
    [{ type: 'null' }, 'null'],
    [{ type: 'weird' }, 'unknown'],
    [{ type: ['string', 'null'] }, 'string | null'],
    [{ type: ['string', 'null'], nullable: true }, 'string | null'],
    [{ type: 'string', nullable: true }, 'string | null'],
    [{ const: 'a' }, '"a"'],
    [{ const: { a: [1, null] } }, '{"a":[1,null]}'],
    [{ enum: [1, 'a', null, true] }, '1 | "a" | null | true'],
    [{ enum: [] }, 'never'],
    [{ type: 'array' }, 'unknown[]'],
    [{ items: { type: 'string' } }, 'string[]'],
    [{ items: { type: ['string', 'number'] } }, '(string | number)[]'],
    [{ items: true }, 'unknown[]'],
    [{ prefixItems: [{ type: 'string' }, { type: 'number' }] }, '[string, number, ...unknown[]]'],
    [{ prefixItems: [{ type: 'string' }], items: false }, '[string]'],
    [{ prefixItems: [{ type: 'string' }], items: { enum: [1, 2] } }, '[string, ...(1 | 2)[]]'],
    [{ items: [{ type: 'string' }], additionalItems: false }, '[string]'],
    [{ items: [{ type: 'string' }], additionalItems: { type: 'number' } }, '[string, ...number[]]'],
    [{ type: 'object' }, 'Record<string, unknown>'],
    [{ additionalProperties: { type: 'number' } }, 'Record<string, number>'],
    [{ additionalProperties: false }, 'Record<string, unknown>'],
    [
      { patternProperties: { a: { type: 'number' }, b: { type: 'string' } } },
      'Record<string, number | string>',
    ],
    [{ required: ['a'] }, 'Record<string, unknown>'],
    [{ anyOf: [{ type: 'string' }, { type: 'number' }] }, 'string | number'],
    [{ oneOf: [{ type: 'string' }], anyOf: [] }, 'string'],
    [{ allOf: [{ type: 'string' }, { enum: ['a', 'b'] }] }, 'string & ("a" | "b")'],
    [{ type: 'string', anyOf: [{ const: 'a' }, { const: 'b' }] }, 'string & ("a" | "b")'],
    [{ $ref: '#/properties/missing' }, 'unknown'],
  ])('%j is %s', (schema, type) => {
    expect(ts(schema).split('\n').at(-1)).toBe(`export type Root = ${type};`)
  })

  it('nests object types and adds an index signature for typed extra keys', () => {
    expect(
      ts({
        properties: {
          a: { properties: { 'b c': { type: 'string' }, d: true }, required: ['d'] },
          e: false,
        },
        additionalProperties: { type: 'number' },
      }),
    ).toBe(`export interface Root {
  a?: {
    "b c"?: string;
    d: unknown;
  };
  e?: never;
  [key: string]: unknown;
}`)
  })

  it('follows a $ref into the document, and stops when it goes in circles', () => {
    expect(
      ts({
        properties: {
          a: { type: 'string' },
          b: { $ref: '#/properties/a' },
          c: { $ref: '#/properties/c' },
          d: { $ref: 'https://example.com/x.json' },
        },
      }),
    ).toBe(`// Not resolved, written as unknown: $ref "#/properties/c"
// Not resolved, written as unknown: $ref "https://example.com/x.json"

export interface Root {
  a?: string;
  b?: string;
  c?: unknown;
  d?: unknown;
}`)
  })

  it('uses a type alias when an object schema is more than its properties', () => {
    expect(ts({ properties: { a: {} }, nullable: true })).toBe(
      'export type Root = {\n  a?: unknown;\n} | null;',
    )
    expect(ts({ type: 'object', properties: {} })).toBe(
      'export type Root = Record<string, unknown>;',
    )
    expect(ts({ $defs: { a: true } }).split('\n\n')[1]).toBe('export type A = unknown;')
  })

  it('rejects a schema that is neither an object nor a boolean', () => {
    expect(() => ts({ properties: { a: 5 } })).toThrow('but one is 5.')
  })
})

describe('schemaToZod', () => {
  it('writes schemas in the order they can be used, with z.lazy() for recursion', () => {
    expect(zod(POST)).toBe(`import { z } from 'zod'

export const AuthorSchema = z.object({
  name: z.string(),
  age: z.number().int().nullable().optional(),
}).describe('Who wrote it.\\nSecond */ line.\\n')
export type Author = z.infer<typeof AuthorSchema>

export const CommentSchema: z.ZodTypeAny = z.object({
  replies: z.array(z.lazy(() => CommentSchema)).optional(),
})
export type Comment = z.infer<typeof CommentSchema>

export const BlogPostSchema: z.ZodTypeAny = z.object({
  id: z.number().int().min(1),
  title: z.string().min(1).max(9).optional().describe('Shown in lists'),
  status: z.enum(['draft', 'published']).default('draft'),
  rating: z.number().max(5).gt(0).nullable().optional(),
  tags: z.array(z.string()).min(1).max(3).optional(),
  author: AuthorSchema,
  parent: z.lazy(() => BlogPostSchema).optional(),
  replies: z.array(CommentSchema).optional(),
  'published-at': z.string().datetime().optional(),
}).describe('A post.')
export type BlogPost = z.infer<typeof BlogPostSchema>`)
  })

  it.each([
    [{}, 'z.unknown()'],
    [
      { type: 'string', format: 'email', pattern: "^a'\\d$" },
      "z.string().email().regex(new RegExp('^a\\'\\\\d$'))",
    ],
    [{ type: 'string', format: 'uri' }, 'z.string().url()'],
    [{ type: 'string', format: 'unknown-format' }, 'z.string()'],
    [
      { type: 'number', exclusiveMaximum: 5, multipleOf: 0.5, minimum: '1' },
      'z.number().lt(5).multipleOf(0.5)',
    ],
    [{ type: 'boolean' }, 'z.boolean()'],
    [{ type: 'null' }, 'z.null()'],
    [{ type: ['null'] }, 'z.null()'],
    [{ type: 'weird' }, 'z.unknown()'],
    [{ type: ['string', 'number', 'null'] }, 'z.union([z.string(), z.number()]).nullable()'],
    [{ const: "it's" }, "z.literal('it\\'s')"],
    [{ const: 5 }, 'z.literal(5)'],
    [{ const: null }, 'z.literal(null)'],
    [{ const: [1] }, 'z.unknown()'],
    [{ const: { a: 1 } }, 'z.unknown()'],
    [{ enum: [1, 'a', null] }, "z.union([z.literal(1), z.literal('a'), z.literal(null)])"],
    [{ enum: [1] }, 'z.literal(1)'],
    [{ enum: [{ a: 1 }] }, 'z.never()'],
    [{ type: 'array' }, 'z.array(z.unknown())'],
    [{ prefixItems: [{ type: 'string' }], minItems: 1 }, 'z.tuple([z.string()]).rest(z.unknown())'],
    [{ prefixItems: [{ type: 'string' }], items: false }, 'z.tuple([z.string()])'],
    [
      { items: [{ type: 'string' }], additionalItems: { type: 'number' } },
      'z.tuple([z.string()]).rest(z.number())',
    ],
    [{ type: 'object' }, 'z.record(z.string(), z.unknown())'],
    [{ additionalProperties: { type: 'number' } }, 'z.record(z.string(), z.number())'],
    [
      { patternProperties: { a: { type: 'number' }, b: { type: 'string' } } },
      'z.record(z.string(), z.union([z.number(), z.string()]))',
    ],
    [{ patternProperties: { a: { type: 'number' } } }, 'z.record(z.string(), z.number())'],
    [{ anyOf: [{ type: 'string' }, { type: 'number' }] }, 'z.union([z.string(), z.number()])'],
    [{ oneOf: [{ type: 'string' }], anyOf: [] }, 'z.string()'],
    [
      { allOf: [{ type: 'string' }, { minLength: 1 }, { type: 'number' }] },
      'z.string().and(z.unknown()).and(z.number())',
    ],
    [{ type: 'string', default: 'a', description: 'd' }, "z.string().default('a').describe('d')"],
    [{ type: 'number', default: 0 }, 'z.number().default(0)'],
    [{ type: 'array', default: [] }, 'z.array(z.unknown()).default([])'],
    [{ type: 'string', nullable: true }, 'z.string().nullable()'],
    [{ $ref: '#/properties/missing' }, 'z.unknown()'],
  ])('%j is %s', (schema, expression) => {
    expect(zodBody(schema)).toBe(`export const RootSchema = ${expression}`)
  })

  it('writes objects with strict and catchall, and booleans as schemas', () => {
    expect(
      zod({
        properties: {
          a: { properties: { 'b c': { type: 'string' } }, additionalProperties: false },
          d: true,
          e: false,
        },
        required: ['e'],
        additionalProperties: { type: 'number' },
      }),
    ).toBe(`import { z } from 'zod'

export const RootSchema = z.object({
  a: z.object({
    'b c': z.string().optional(),
  }).strict().optional(),
  d: z.unknown().optional(),
  e: z.never(),
}).catchall(z.number())
export type Root = z.infer<typeof RootSchema>`)
  })

  it('follows a $ref into the document and notes the ones it cannot resolve', () => {
    expect(
      zod({
        properties: {
          a: { type: 'string' },
          b: { $ref: '#/properties/a' },
          c: { $ref: '#/properties/c' },
          d: { $ref: 5 },
        },
      }),
    ).toBe(`// Not resolved, written as unknown: $ref "#/properties/c"
// Not resolved, written as unknown: $ref "5"

import { z } from 'zod'

export const RootSchema = z.object({
  a: z.string().optional(),
  b: z.string().optional(),
  c: z.unknown().optional(),
  d: z.unknown().optional(),
})
export type Root = z.infer<typeof RootSchema>`)
  })

  it('writes a definition before the schema that uses it', () => {
    const out = zod({
      $defs: { b: { $ref: '#/$defs/a' }, a: { type: 'string' } },
      $ref: '#/$defs/b',
    })
    expect(out.match(/export const \w+/g)).toEqual([
      'export const ASchema',
      'export const BSchema',
      'export const RootSchema',
    ])
    expect(out).toContain('export const BSchema = ASchema')
  })

  it('rejects a schema that is neither an object nor a boolean', () => {
    expect(() => zod({ items: 'x' })).toThrow('but one is "x".')
  })
})

describe('schemaToOpenApi', () => {
  it('writes a whole document, in YAML or JSON', () => {
    expect(schemaToOpenApi(json({ title: 'Blog post', type: 'string' }))).toBe(`openapi: 3.0.3
info:
  title: Blog post
  version: 1.0.0
paths: {}
components:
  schemas:
    BlogPost:
      title: Blog post
      type: string`)
    expect(JSON.parse(schemaToOpenApi('{}', { format: 'json', rootName: 'thing' }))).toEqual({
      openapi: '3.0.3',
      info: { title: 'Thing', version: '1.0.0' },
      paths: {},
      components: { schemas: { Thing: {} } },
    })
  })

  it('moves definitions to components and rewrites references', () => {
    expect(
      openApi({
        $schema: 'x',
        $id: 'y',
        properties: {
          a: { $ref: '#/$defs/a~1b' },
          b: { $ref: '#/definitions/Root', description: 'next to a ref' },
          c: { $ref: '#' },
          d: { $ref: 'other.json' },
          e: { $ref: 5 },
        },
        $defs: { 'a/b': { type: 'string' } },
        definitions: { Root: { type: 'integer' }, 'a b': true },
      }),
    ).toEqual({
      Root: {
        properties: {
          a: { $ref: '#/components/schemas/a_b' },
          b: { allOf: [{ $ref: '#/components/schemas/Root2' }], description: 'next to a ref' },
          c: { $ref: '#/components/schemas/Root' },
          d: { $ref: 'other.json' },
          e: { $ref: 5 },
        },
      },
      a_b: { type: 'string' },
      Root2: { type: 'integer' },
      a_b2: {},
    })
  })

  it.each([
    [{ type: ['string', 'null'] }, { type: 'string', nullable: true }],
    [{ type: 'null' }, { nullable: true, enum: [null] }],
    [
      { type: ['string', 'integer', 'null'] },
      { anyOf: [{ type: 'string' }, { type: 'integer' }], nullable: true },
    ],
    [
      { anyOf: [{ type: 'string' }, { type: 'null' }] },
      { anyOf: [{ type: 'string' }], nullable: true },
    ],
    [{ oneOf: [{ type: 'null' }] }, { nullable: true }],
    [{ anyOf: 'x', allOf: [true, false] }, { allOf: [{}, { not: {} }] }],
    [
      { const: 5, examples: [5, 6], $comment: 'x' },
      { enum: [5], example: 5 },
    ],
    [{ examples: [] }, {}],
    [{ examples: 'x' }, {}],
    [
      { exclusiveMinimum: 1, exclusiveMaximum: 9 },
      { minimum: 1, exclusiveMinimum: true, maximum: 9, exclusiveMaximum: true },
    ],
    [
      { minimum: 1, exclusiveMinimum: true },
      { minimum: 1, exclusiveMinimum: true },
    ],
    [
      { if: { type: 'string' }, patternProperties: { a: {} } },
      { 'x-if': { type: 'string' }, 'x-patternProperties': { a: {} } },
    ],
    [
      { not: { type: ['null', 'string'] }, additionalProperties: true },
      { not: { type: 'string', nullable: true }, additionalProperties: true },
    ],
    [
      { additionalProperties: { const: 1 }, properties: 'x' },
      { additionalProperties: { enum: [1] }, properties: {} },
    ],
    [{ items: { type: ['string', 'null'] } }, { items: { type: 'string', nullable: true } }],
    [
      { prefixItems: [{ type: 'string' }, { type: 'string' }], items: false },
      { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 },
    ],
    [
      {
        items: [{ type: 'string' }, { type: 'integer' }],
        additionalItems: { type: 'boolean' },
        minItems: 0,
      },
      {
        type: 'array',
        items: { anyOf: [{ type: 'string' }, { type: 'integer' }, { type: 'boolean' }] },
        minItems: 0,
      },
    ],
    [
      { prefixItems: [{ const: 1 }], items: false, maxItems: 5 },
      { type: 'array', items: { enum: [1] }, minItems: 1, maxItems: 5 },
    ],
  ])('%j', (schema, converted) => {
    expect(openApi(schema).Root).toEqual(converted)
  })

  it('rejects a schema that is neither an object nor a boolean', () => {
    expect(() => openApi({ properties: { a: 5 } })).toThrow(ToolError)
  })
})
