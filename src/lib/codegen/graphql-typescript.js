// TypeScript types from a GraphQL schema. Fields are nullable unless marked
// with "!", as in GraphQL; input fields that may be null may also be left out.
import { parseGraphql } from '#lib/markup/graphql.js'
import { ToolError } from '#toolkit/tool-error.js'

const SCALARS = {
  ID: 'string',
  String: 'string',
  Int: 'number',
  Float: 'number',
  Boolean: 'boolean',
}

const KINDS = {
  ObjectTypeDefinition: 'object',
  ObjectTypeExtension: 'object',
  InterfaceTypeDefinition: 'object',
  InterfaceTypeExtension: 'object',
  InputObjectTypeDefinition: 'input',
  InputObjectTypeExtension: 'input',
  EnumTypeDefinition: 'enum',
  EnumTypeExtension: 'enum',
  UnionTypeDefinition: 'union',
  UnionTypeExtension: 'union',
  ScalarTypeDefinition: 'scalar',
}

const capital = (name) => name.charAt(0).toUpperCase() + name.slice(1)

/** A type reference: Post! is Post, [Post!] is Post[] | null. */
function typeOf(node, nullable = true) {
  if (node.kind === 'NonNullType') return typeOf(node.type, false)
  let out
  if (node.kind === 'ListType') {
    const item = typeOf(node.type)
    out = `${item.includes(' ') ? `(${item})` : item}[]`
  } else out = SCALARS[node.name.value] ?? node.name.value
  return nullable ? `${out} | null` : out
}

function docComment(node, indent) {
  const lines = node.description ? node.description.value.split('\n') : []
  const deprecated = node.directives?.find((directive) => directive.name.value === 'deprecated')
  if (deprecated) {
    const reason = deprecated.arguments?.find((argument) => argument.name.value === 'reason')
    lines.push(`@deprecated${reason?.value.kind === 'StringValue' ? ` ${reason.value.value}` : ''}`)
  }
  if (lines.length === 0) return ''
  const safe = lines.map((line) => line.replace(/\*\//g, '*\\/'))
  if (safe.length === 1) return `${indent}/** ${safe[0]} */\n`
  return `${indent}/**\n${safe.map((line) => `${indent} * ${line}`.trimEnd()).join('\n')}\n${indent} */\n`
}

function fieldLine(field, input) {
  const type = typeOf(field.type)
  // An input field that may be null, or has a default, may be left out.
  const optional = input && (field.type.kind !== 'NonNullType' || field.defaultValue) ? '?' : ''
  return `${docComment(field, '  ')}  ${field.name.value}${optional}: ${type};`
}

const block = (head, lines) => `${head} {${lines.length ? `\n${lines.join('\n')}\n` : ''}}`

export function graphqlToTypeScript(text) {
  const document = parseGraphql(text)
  // An "extend" adds to the definition of the same name.
  const types = new Map()
  for (const node of document.definitions) {
    const kind = KINDS[node.kind]
    if (!kind) continue
    const name = node.name.value
    const entry = types.get(name) ?? {
      name,
      kind,
      node,
      fields: [],
      parents: [],
      values: [],
      members: [],
    }
    entry.fields.push(...(node.fields ?? []))
    entry.parents.push(...(node.interfaces ?? []).map((parent) => parent.name.value))
    entry.values.push(...(node.values ?? []))
    entry.members.push(...(node.types ?? []).map((member) => member.name.value))
    types.set(name, entry)
  }
  if (types.size === 0) {
    throw new ToolError('There are no type definitions here. Paste a GraphQL schema, not a query.')
  }

  const blocks = []
  for (const { name, kind, node, fields, parents, values, members } of types.values()) {
    const doc = docComment(node, '')
    if (kind === 'scalar') {
      const note = doc || '/** A custom scalar: replace unknown with the type it is sent as. */\n'
      blocks.push(`${note}export type ${name} = unknown;`)
    } else if (kind === 'enum') {
      const names = values.map((value) => `'${value.name.value}'`)
      const line = `export type ${name} = ${names.join(' | ') || 'never'};`
      blocks.push(
        doc +
          (line.length <= 80
            ? line
            : `export type ${name} =\n${names.map((n) => `  | ${n}`).join('\n')};`),
      )
    } else if (kind === 'union') {
      blocks.push(`${doc}export type ${name} = ${members.join(' | ') || 'never'};`)
    } else {
      const heritage = parents.length ? ` extends ${[...new Set(parents)].join(', ')}` : ''
      blocks.push(
        doc +
          block(
            `export interface ${name}${heritage}`,
            fields.map((field) => fieldLine(field, kind === 'input')),
          ),
      )
      // The arguments of each field, as the type a resolver receives.
      for (const field of fields) {
        if (kind === 'input' || !field.arguments?.length) continue
        blocks.push(
          block(
            `export interface ${name}${capital(field.name.value)}Args`,
            field.arguments.map((argument) => fieldLine(argument, true)),
          ),
        )
      }
    }
  }
  return blocks.join('\n\n')
}
