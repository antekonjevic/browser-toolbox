import { minifyGraphql } from '#lib/markup/graphql.js'

export const inputLabel = 'GraphQL'

export const run = (input) => minifyGraphql(input)

export const examples = [
  {
    input:
      '# Fetch a hero\nquery Hero($episode: Episode = JEDI) {\n  hero(episode: $episode) {\n    name\n    friends { name }\n  }\n}',
    output: 'query Hero($episode:Episode=JEDI){hero(episode:$episode){name friends{name}}}',
  },
  {
    input: 'type User {\n  id: ID!\n  tags: [String!]!\n}',
    output: 'type User{id:ID!tags:[String!]!}',
  },
]

export const invalid = ['{ a', 'query ($x: ) { a }']
