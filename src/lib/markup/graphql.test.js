import { describe, expect, it } from 'vitest'
import { formatGraphql, minifyGraphql, parseGraphql } from './graphql.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('parseGraphql', () => {
  it('reads queries and schema definitions', () => {
    expect(parseGraphql('{ a }').definitions).toHaveLength(1)
    expect(parseGraphql('type A { b: Int }\nscalar Date').definitions).toHaveLength(2)
  })

  it('reports errors with a line and column', () => {
    expect(() => parseGraphql('query {\n  a(')).toThrow(
      new ToolError('Line 2, column 5: Expected Name, found <EOF>.'),
    )
    expect(() => parseGraphql('{ a }}')).toThrow('Line 1, column 6: Unexpected "}".')
    expect(() => parseGraphql('  \n')).toThrow('There is no GraphQL to read.')
  })
})

describe('formatGraphql', () => {
  it('prints with two-space indentation and drops comments', () => {
    expect(formatGraphql('# hi\nquery Q($id: ID!){ user(id:$id){ name, ...F } }')).toBe(
      'query Q($id: ID!) {\n  user(id: $id) {\n    name\n    ...F\n  }\n}',
    )
  })
})

describe('minifyGraphql', () => {
  it('removes ignored characters', () => {
    expect(minifyGraphql('query {\n  a(x: 1, y: "s t") { b, c } # note\n}')).toBe(
      'query{a(x:1 y:"s t"){b c}}',
    )
  })

  it('refuses documents that do not parse', () => {
    expect(() => minifyGraphql('{ a')).toThrow(ToolError)
  })
})
