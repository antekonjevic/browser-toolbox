import { graphqlToTypeScript } from '#lib/codegen/graphql-typescript.js'

export const inputLabel = 'GraphQL schema'
export const outputLabel = 'TypeScript'

export const run = (input) => graphqlToTypeScript(input)

export const examples = [
  {
    input:
      'type User implements Node {\n  id: ID!\n  name: String\n  role: Role!\n  posts(first: Int = 10): [Post!]!\n}\n\ninterface Node {\n  id: ID!\n}\n\ntype Post {\n  id: ID!\n  title: String!\n  publishedAt: DateTime\n}\n\nenum Role {\n  ADMIN\n  EDITOR\n}\n\nscalar DateTime',
    output:
      "export interface User extends Node {\n  id: string;\n  name: string | null;\n  role: Role;\n  posts: Post[];\n}\n\nexport interface UserPostsArgs {\n  first?: number | null;\n}\n\nexport interface Node {\n  id: string;\n}\n\nexport interface Post {\n  id: string;\n  title: string;\n  publishedAt: DateTime | null;\n}\n\nexport type Role = 'ADMIN' | 'EDITOR';\n\n/** A custom scalar: replace unknown with the type it is sent as. */\nexport type DateTime = unknown;",
  },
  {
    input:
      '"""What to search for."""\ninput SearchInput {\n  text: String!\n  limit: Int = 20\n  tags: [String!]\n}\n\nunion SearchResult = User | Post',
    output:
      '/** What to search for. */\nexport interface SearchInput {\n  text: string;\n  limit?: number | null;\n  tags?: string[] | null;\n}\n\nexport type SearchResult = User | Post;',
  },
]

export const invalid = ['query { me { id } }', 'type User {']
