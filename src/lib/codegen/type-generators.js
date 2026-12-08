// Type definitions in several languages from the shape of sample JSON (see
// json-shape.js). Each generator is its own export, so a tool bundles only
// the one it uses.
import {
  camelCase,
  nameShapes,
  requireRootName,
  safeStart,
  shapeOf,
  snakeCase,
} from './json-shape.js'

function prepare(text, rootName) {
  requireRootName(rootName)
  const shape = shapeOf(text)
  return { shape, ...nameShapes(shape, rootName) }
}

/** Field names unique within one type: a second "id" becomes "id2". */
function uniqueNames(fields, nameFor) {
  const used = new Set()
  return fields.map((field) => {
    const base = nameFor(field.key)
    let name = base
    for (let n = 2; used.has(name); n++) name = `${base}${n}`
    used.add(name)
    return name
  })
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/

// TypeScript ----------------------------------------------------------------

export function jsonToTypeScript(text, { rootName = 'Root' } = {}) {
  const { shape, root, ordered, nameOf } = prepare(text, rootName)
  const type = (s, inArray = false) => {
    let out
    if (s.kind === 'union') out = s.options.map((o) => type(o)).join(' | ')
    else if (s.kind === 'array') out = `${type(s.items, true)}[]`
    else if (s.kind === 'object') out = nameOf(s)
    else out = { integer: 'number', never: 'unknown' }[s.kind] ?? s.kind
    if (s.nullable) out += ' | null'
    return inArray && out.includes(' ') ? `(${out})` : out
  }
  const blocks = ordered.map(({ name, shape: s }) => {
    const lines = s.fields.map(({ key, shape: f, optional }) => {
      const property = IDENTIFIER.test(key) ? key : JSON.stringify(key)
      return `  ${property}${optional ? '?' : ''}: ${type(f)};`
    })
    return `export interface ${name} {\n${lines.join('\n')}${lines.length ? '\n' : ''}}`
  })
  if (shape.kind !== 'object') blocks.unshift(`export type ${root} = ${type(shape)};`)
  return blocks.join('\n\n')
}

// Zod -----------------------------------------------------------------------

export function jsonToZod(text, { rootName = 'Root' } = {}) {
  const { shape, root, objects, nameOf } = prepare(text, rootName)
  const schema = (s) => {
    let out
    if (s.kind === 'union') out = `z.union([${s.options.map(schema).join(', ')}])`
    else if (s.kind === 'array') out = `z.array(${schema(s.items)})`
    else if (s.kind === 'object') out = `${nameOf(s)}Schema`
    else if (s.kind === 'integer') out = 'z.number().int()'
    else if (s.kind === 'never') out = 'z.unknown()'
    else out = `z.${s.kind}()`
    return s.nullable ? `${out}.nullable()` : out
  }
  const blocks = objects.map(({ name, shape: s }) => {
    const lines = s.fields.map(({ key, shape: f, optional }) => {
      const property = IDENTIFIER.test(key) ? key : `'${key.replace(/[\\']/g, '\\$&')}'`
      return `  ${property}: ${schema(f)}${optional ? '.optional()' : ''},`
    })
    return [
      `export const ${name}Schema = z.object({${lines.length ? `\n${lines.join('\n')}\n` : ''}})`,
      `export type ${name} = z.infer<typeof ${name}Schema>`,
    ].join('\n')
  })
  if (shape.kind !== 'object') {
    blocks.push(
      `export const ${root}Schema = ${schema(shape)}\nexport type ${root} = z.infer<typeof ${root}Schema>`,
    )
  }
  return [`import { z } from 'zod'`, ...blocks].join('\n\n')
}

// Go ------------------------------------------------------------------------

const GO_INITIALISMS = new Set([
  'acl',
  'api',
  'ascii',
  'cpu',
  'css',
  'dns',
  'eof',
  'guid',
  'html',
  'http',
  'https',
  'id',
  'ip',
  'json',
  'lhs',
  'qps',
  'ram',
  'rhs',
  'rpc',
  'sla',
  'smtp',
  'sql',
  'ssh',
  'tcp',
  'tls',
  'ttl',
  'udp',
  'ui',
  'uid',
  'uuid',
  'uri',
  'url',
  'utf8',
  'vm',
  'xml',
  'xmpp',
  'xsrf',
  'xss',
])

// The characters encoding/json accepts in a field's tag name.
const GO_TAG = /^[\p{L}\p{N} !#$%&()*+\-./:;<=>?@[\]^_{|}~]+$/u

const goName = (key) =>
  safeStart(
    snakeCase(key)
      .split('_')
      .filter(Boolean)
      .map((word) =>
        GO_INITIALISMS.has(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1),
      )
      .join(''),
    'Field',
  ).replace(/^_/, 'X')

/** Lines up columns the way gofmt does. */
function columns(rows, indent) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)))
  return rows.map(
    (row) =>
      indent + row.map((cell, i) => (i < row.length - 1 ? cell.padEnd(widths[i]) : cell)).join(' '),
  )
}

export function jsonToGo(text, { rootName = 'Root' } = {}) {
  const prepared = prepare(text, rootName)
  const { shape, ordered } = prepared
  // Type names follow Go's initialisms too: Id becomes ID.
  const root = goName(prepared.root)
  const nameOf = (s) => goName(prepared.nameOf(s))
  const type = (s) => {
    if (s.kind === 'array') return `[]${type(s.items)}`
    const base =
      s.kind === 'object'
        ? nameOf(s)
        : ({ integer: 'int64', number: 'float64', string: 'string', boolean: 'bool' }[s.kind] ??
          'any')
    return s.nullable && base !== 'any' ? `*${base}` : base
  }
  const blocks = ordered.map(({ name: plain, shape: s }) => {
    const name = goName(plain)
    // encoding/json ignores a tag with other characters, such as " or a comma.
    const usable = s.fields.filter(({ key }) => GO_TAG.test(key))
    const skipped = s.fields
      .filter(({ key }) => !GO_TAG.test(key))
      .map(({ key }) => `\t// ${JSON.stringify(key)} cannot be a struct tag; decode it with a map.`)
    if (s.fields.length === 0) return `type ${name} struct{}`
    const names = uniqueNames(usable, goName)
    const rows = usable.map(({ key, shape: f, optional }, i) => {
      let t = type(f)
      // A missing field needs a pointer to tell it from a zero value.
      if (optional && !/^[*[]|^any$/.test(t)) t = `*${t}`
      return [names[i], t, `\`json:"${key}${optional ? ',omitempty' : ''}"\``]
    })
    const lines = [...(rows.length ? columns(rows, '\t') : []), ...skipped]
    return `type ${name} struct {\n${lines.join('\n')}\n}`
  })
  if (shape.kind !== 'object') blocks.unshift(`type ${root} ${type(shape)}`)
  return blocks.join('\n\n')
}

// Rust (Serde) --------------------------------------------------------------

const RUST_KEYWORDS = new Set(
  (
    'as async await break const continue crate dyn else enum extern false fn for if impl in let loop ' +
    'match mod move mut pub ref return self static struct super trait true type unsafe use where while ' +
    'abstract become box do final macro override priv typeof unsized virtual yield try'
  ).split(' '),
)

export function jsonToRust(text, { rootName = 'Root' } = {}) {
  const { shape, root, ordered, nameOf } = prepare(text, rootName)
  let value = false
  const type = (s) => {
    let out
    if (s.kind === 'array') out = `Vec<${type(s.items)}>`
    else if (s.kind === 'object') out = nameOf(s)
    else {
      out = { integer: 'i64', number: 'f64', string: 'String', boolean: 'bool' }[s.kind]
      if (!out) {
        value = true
        return 'Value'
      }
    }
    return s.nullable ? `Option<${out}>` : out
  }
  const blocks = ordered.map(({ name, shape: s }) => {
    const names = uniqueNames(s.fields, (key) => safeStart(snakeCase(key), 'field'))
    const lines = s.fields.flatMap(({ key, shape: f, optional }, i) => {
      let t = type(f)
      if (optional && !t.startsWith('Option<')) t = `Option<${t}>`
      const name = RUST_KEYWORDS.has(names[i]) ? `r#${names[i]}` : names[i]
      const rename = names[i] === key ? [] : [`    #[serde(rename = ${JSON.stringify(key)})]`]
      return [...rename, `    pub ${name}: ${t},`]
    })
    return `#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct ${name} {${
      lines.length ? `\n${lines.join('\n')}\n` : ''
    }}`
  })
  if (shape.kind !== 'object') blocks.unshift(`pub type ${root} = ${type(shape)};`)
  const uses = ['use serde::{Deserialize, Serialize};']
  if (value) uses.push('use serde_json::Value;')
  return [uses.join('\n'), ...blocks].join('\n\n')
}

// Kotlin (kotlinx.serialization) --------------------------------------------

const KOTLIN_KEYWORDS = new Set(
  (
    'as break class continue do else false for fun if in interface is null object package return ' +
    'super this throw true try typealias typeof val var when while'
  ).split(' '),
)

export function jsonToKotlin(text, { rootName = 'Root' } = {}) {
  const { shape, root, ordered, nameOf } = prepare(text, rootName)
  let element = false
  let serialName = false
  const type = (s) => {
    let out
    if (s.kind === 'array') out = `List<${type(s.items)}>`
    else if (s.kind === 'object') out = nameOf(s)
    else {
      out = { integer: 'Long', number: 'Double', string: 'String', boolean: 'Boolean' }[s.kind]
      if (!out) {
        element = true
        out = 'JsonElement'
      }
    }
    return s.nullable ? `${out}?` : out
  }
  const blocks = ordered.map(({ name, shape: s }) => {
    if (s.fields.length === 0) return `@Serializable\nclass ${name}`
    const names = uniqueNames(s.fields, (key) => safeStart(camelCase(key), 'field'))
    const lines = s.fields.flatMap(({ key, shape: f, optional }, i) => {
      let t = type(f)
      if (optional && !t.endsWith('?')) t += '?'
      const name =
        KOTLIN_KEYWORDS.has(names[i]) || names[i].startsWith('_') ? `\`${names[i]}\`` : names[i]
      const lines = []
      if (names[i] !== key) {
        serialName = true
        lines.push(`    @SerialName(${JSON.stringify(key).replace(/\$/g, '\\$')})`)
      }
      lines.push(`    val ${name}: ${t}${t.endsWith('?') ? ' = null' : ''},`)
      return lines
    })
    return `@Serializable\ndata class ${name}(\n${lines.join('\n')}\n)`
  })
  if (shape.kind !== 'object') blocks.unshift(`typealias ${root} = ${type(shape)}`)
  const imports = []
  if (serialName) imports.push('import kotlinx.serialization.SerialName')
  imports.push('import kotlinx.serialization.Serializable')
  if (element) imports.push('import kotlinx.serialization.json.JsonElement')
  return [imports.join('\n'), ...blocks].join('\n\n')
}

// Python: dataclasses and Pydantic ------------------------------------------

const PYTHON_KEYWORDS = new Set(
  (
    'False None True and as assert async await break class continue def del elif else except finally ' +
    'for from global if import in is lambda nonlocal not or pass raise return try while with yield'
  ).split(' '),
)

function python(text, rootName, pydantic) {
  const { shape, root, objects, nameOf } = prepare(text, rootName)
  const typing = new Set()
  const type = (s) => {
    let out
    if (s.kind === 'union') {
      typing.add('Union')
      out = `Union[${s.options.map(type).join(', ')}]`
    } else if (s.kind === 'array') out = `list[${type(s.items)}]`
    else if (s.kind === 'object') out = nameOf(s)
    else {
      out = { integer: 'int', number: 'float', string: 'str', boolean: 'bool' }[s.kind]
      if (!out) {
        typing.add('Any')
        return 'Any'
      }
    }
    if (s.nullable) {
      typing.add('Optional')
      return `Optional[${out}]`
    }
    return out
  }
  let field = false
  const blocks = objects.map(({ name, shape: s }) => {
    const names = uniqueNames(s.fields, (key) => {
      // Dataclasses take the JSON keys as they are; Pydantic can alias them.
      if (!pydantic && IDENTIFIER.test(key) && !key.includes('$') && !PYTHON_KEYWORDS.has(key))
        return key
      // Pydantic keeps names with a leading _ private, so none start with one.
      const name = snakeCase(key)
      if (name === '' || /^\d/.test(name)) return `field_${name}`.replace(/_$/, '')
      return PYTHON_KEYWORDS.has(name) ? `${name}_` : name
    })
    const rows = s.fields.map(({ key, shape: f, optional }, i) => {
      let t = type(f)
      if (optional && !t.startsWith('Optional[') && t !== 'Any') {
        typing.add('Optional')
        t = `Optional[${t}]`
      }
      const renamed = names[i] !== key
      let line = `    ${names[i]}: ${t}`
      if (pydantic && renamed) {
        field = true
        line += optional
          ? ` = Field(default=None, alias=${JSON.stringify(key)})`
          : ` = Field(alias=${JSON.stringify(key)})`
      } else if (optional) line += ' = None'
      if (!pydantic && renamed) line += `  # JSON key: ${JSON.stringify(key)}`
      return { line, optional }
    })
    // Dataclass fields with defaults must come after those without.
    const ordered = pydantic
      ? rows
      : [...rows.filter((r) => !r.optional), ...rows.filter((r) => r.optional)]
    const body = ordered.length ? ordered.map((r) => r.line).join('\n') : '    pass'
    return `${pydantic ? '' : '@dataclass\n'}class ${name}${pydantic ? '(BaseModel)' : ''}:\n${body}`
  })
  if (shape.kind !== 'object') blocks.push(`${root} = ${type(shape)}`)
  // Import groups as isort writes them: __future__, the standard library, then others.
  const standard = []
  if (!pydantic && objects.length > 0) standard.push('from dataclasses import dataclass')
  if (typing.size > 0) standard.push(`from typing import ${[...typing].sort().join(', ')}`)
  const others =
    pydantic && objects.length > 0 ? `from pydantic import BaseModel${field ? ', Field' : ''}` : ''
  const imports = ['from __future__ import annotations', standard.join('\n'), others]
  return [imports.filter(Boolean).join('\n\n'), ...blocks].join('\n\n\n')
}

export const jsonToPython = (text, { rootName = 'Root' } = {}) => python(text, rootName, false)

export const jsonToPydantic = (text, { rootName = 'Root' } = {}) => python(text, rootName, true)

// JSON Schema ---------------------------------------------------------------

export function jsonToSchema(text) {
  const shape = shapeOf(text)
  const KINDS = {
    integer: 'integer',
    number: 'number',
    string: 'string',
    boolean: 'boolean',
    null: 'null',
  }
  const schema = (s) => {
    let out
    if (s.kind === 'union') {
      // Plain types list together; objects and arrays need anyOf.
      const simple = s.options.every((o) => KINDS[o.kind])
      out = simple
        ? { type: s.options.map((o) => KINDS[o.kind]) }
        : { anyOf: s.options.map(schema) }
    } else if (s.kind === 'array') {
      out = { type: 'array' }
      if (s.items.kind !== 'never') out.items = schema(s.items)
    } else if (s.kind === 'object') {
      out = { type: 'object', properties: {} }
      for (const field of s.fields) out.properties[field.key] = schema(field.shape)
      const required = s.fields.filter((f) => !f.optional).map((f) => f.key)
      if (required.length > 0) out.required = required
    } else out = { type: KINDS[s.kind] }
    if (s.nullable) {
      if (out.anyOf) out.anyOf.push({ type: 'null' })
      else if (Array.isArray(out.type)) out.type.push('null')
      else out.type = [out.type, 'null']
    }
    return out
  }
  return JSON.stringify(
    { $schema: 'https://json-schema.org/draft/2020-12/schema', ...schema(shape) },
    null,
    2,
  )
}
