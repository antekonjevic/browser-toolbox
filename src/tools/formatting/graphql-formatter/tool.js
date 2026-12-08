import { formatGraphql } from '#lib/markup/graphql.js'

export const inputLabel = 'GraphQL'

export const run = (input) => formatGraphql(input)

export const examples = [
  {
    input:
      'query Hero($episode: Episode = JEDI) { hero(episode: $episode) { name, friends { name } } }',
    output:
      'query Hero($episode: Episode = JEDI) {\n  hero(episode: $episode) {\n    name\n    friends {\n      name\n    }\n  }\n}',
  },
  {
    input:
      '"""A person."""\ntype User @key(fields: "id") { id: ID! name(short: Boolean = false): String }',
    output:
      '"""A person."""\ntype User @key(fields: "id") {\n  id: ID!\n  name(short: Boolean = false): String\n}',
  },
]

export const invalid = ['query { a(', '{ a }}']
