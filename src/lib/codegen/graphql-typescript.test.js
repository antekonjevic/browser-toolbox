import { describe, expect, it } from 'vitest'
import { graphqlToTypeScript } from './graphql-typescript.js'
import { ToolError } from '#toolkit/tool-error.js'

const SCHEMA = `"""
A person who can log in.
Second line.
"""
type User implements Node & Timestamps {
  id: ID!
  name: String
  "Their role */ in the team"
  role: Role!
  posts(first: Int = 10, after: String, filter: PostFilter!): [Post!]!
  friends: [User]
  matrix: [[Int!]]!
  oldName: String @deprecated(reason: "Use name")
  older: String @deprecated
}
interface Node { id: ID! }
interface Timestamps { createdAt: DateTime! }
type Post implements Node { id: ID! title: String! author: User! }
enum Role { ADMIN EDITOR VIEWER }
enum LongEnumerationWithManyValues { FIRST_VALUE_HERE SECOND_VALUE_HERE THIRD_VALUE_HERE FOURTH_VALUE_HERE }
union SearchResult = User | Post
scalar DateTime
"An instant" scalar Instant
input PostFilter { query: String, tags: [String!], limit: Int! = 20, from: DateTime! }
type Query { me: User user(id: ID!): User search(text: String!): [SearchResult!]! }
extend type Query { posts: [Post!]! }
extend enum Role { GUEST }
extend union SearchResult = Query
extend type Missing { a: Int }
schema { query: Query }
directive @auth on FIELD_DEFINITION
query Q { me { id } }
type Empty`

describe('graphqlToTypeScript', () => {
  // The expected output compiles with tsc --strict.
  it('writes a type for every definition', () => {
    expect(graphqlToTypeScript(SCHEMA)).toBe(`/**
 * A person who can log in.
 * Second line.
 */
export interface User extends Node, Timestamps {
  id: string;
  name: string | null;
  /** Their role *\\/ in the team */
  role: Role;
  posts: Post[];
  friends: (User | null)[] | null;
  matrix: (number[] | null)[];
  /** @deprecated Use name */
  oldName: string | null;
  /** @deprecated */
  older: string | null;
}

export interface UserPostsArgs {
  first?: number | null;
  after?: string | null;
  filter: PostFilter;
}

export interface Node {
  id: string;
}

export interface Timestamps {
  createdAt: DateTime;
}

export interface Post extends Node {
  id: string;
  title: string;
  author: User;
}

export type Role = 'ADMIN' | 'EDITOR' | 'VIEWER' | 'GUEST';

export type LongEnumerationWithManyValues =
  | 'FIRST_VALUE_HERE'
  | 'SECOND_VALUE_HERE'
  | 'THIRD_VALUE_HERE'
  | 'FOURTH_VALUE_HERE';

export type SearchResult = User | Post | Query;

/** A custom scalar: replace unknown with the type it is sent as. */
export type DateTime = unknown;

/** An instant */
export type Instant = unknown;

export interface PostFilter {
  query?: string | null;
  tags?: string[] | null;
  limit?: number;
  from: DateTime;
}

export interface Query {
  me: User | null;
  user: User | null;
  search: SearchResult[];
  posts: Post[];
}

export interface QueryUserArgs {
  id: string;
}

export interface QuerySearchArgs {
  text: string;
}

export interface Missing {
  a: number | null;
}

export interface Empty {}`)
  })

  it('handles definitions with nothing in them', () => {
    expect(
      graphqlToTypeScript(
        'enum E union U input I type T { a(b: Int = 1): Int @deprecated(reason: 5) }',
      ),
    ).toBe(
      [
        'export type E = never;',
        'export type U = never;',
        'export interface I {}',
        'export interface T {\n  /** @deprecated */\n  a: number | null;\n}',
        'export interface TAArgs {\n  b?: number | null;\n}',
      ].join('\n\n'),
    )
  })

  it('rejects a document without type definitions', () => {
    expect(() => graphqlToTypeScript('query { me { id } }')).toThrow(
      'There are no type definitions here. Paste a GraphQL schema, not a query.',
    )
    expect(() => graphqlToTypeScript('type {')).toThrow(ToolError)
    expect(() => graphqlToTypeScript(' ')).toThrow(ToolError)
  })
})
