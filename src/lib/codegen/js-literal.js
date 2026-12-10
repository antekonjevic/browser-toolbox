// A reader for the object literal in a JavaScript config file. It never runs
// the code: a value that is not a literal is kept as its source text. Nodes:
//   { type: 'object', members: [{ key, value }] }   key is null for a spread or computed key
//   { type: 'array', items }
//   { type: 'string' | 'number' | 'boolean' | 'null', value }   a number keeps its text
//   { type: 'raw', text }
import { lineColumn } from '#lib/data/json.js'
import { ToolError } from '#toolkit/tool-error.js'

const CLOSERS = { '(': ')', '[': ']', '{': '}' }
const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }
const WORDS = { true: ['boolean', true], false: ['boolean', false], null: ['null', null] }

// Brackets inside brackets: deeper than anyone writes. Without a limit, a
// hostile text would use up the stack.
const MAX_DEPTH = 200

class Reader {
  constructor(text) {
    this.text = text
    this.pos = 0
    this.depth = 0
  }

  /** What `read` returns for the bracket at the reader's place, counted as one level deeper. */
  inside(read) {
    if (++this.depth > MAX_DEPTH) {
      this.fail(
        this.pos,
        `this ${this.text[this.pos]} is nested more than ${MAX_DEPTH} levels deep.`,
      )
    }
    const result = read()
    this.depth--
    return result
  }

  fail(offset, message) {
    const { line, column } = lineColumn(this.text, offset)
    throw new ToolError(`Line ${line}, column ${column}: ${message}`)
  }

  /** Steps over white space and comments. */
  space() {
    const { text } = this
    for (;;) {
      if (/\s/.test(text[this.pos] ?? '')) this.pos++
      else if (text.startsWith('//', this.pos)) {
        const end = text.indexOf('\n', this.pos)
        this.pos = end === -1 ? text.length : end
      } else if (text.startsWith('/*', this.pos)) {
        const end = text.indexOf('*/', this.pos + 2)
        if (end === -1) this.fail(this.pos, 'this comment is never closed with */.')
        this.pos = end + 2
      } else return
    }
  }

  /** Steps over a quoted string and returns what it holds. */
  string() {
    const { text } = this
    const start = this.pos
    const quote = text[this.pos++]
    let value = ''
    for (;;) {
      const char = text[this.pos]
      if (char === undefined || (char === '\n' && quote !== '`')) {
        this.fail(start, `this string is never closed with ${quote}.`)
      }
      this.pos++
      if (char === quote) return value
      if (char !== '\\') {
        value += char
        continue
      }
      const next = text[this.pos++] ?? ''
      const code = /^u\{([0-9a-f]+)\}|^u([0-9a-f]{4})|^x([0-9a-f]{2})/i.exec(
        text.slice(this.pos - 1),
      )
      if (code) {
        value += String.fromCodePoint(parseInt(code[1] ?? code[2] ?? code[3], 16))
        this.pos += code[0].length - 1
      } else if (next !== '\n') value += ESCAPES[next] ?? next
    }
  }

  /** Steps over a template literal: its text, or null when it holds ${…}. */
  template() {
    const { text } = this
    const start = this.pos
    let plain = true
    this.pos++
    while (text[this.pos] !== '`') {
      if (this.pos >= text.length) this.fail(start, 'this string is never closed with `.')
      if (text[this.pos] === '\\') this.pos += 2
      else if (text.startsWith('${', this.pos)) {
        plain = false
        this.pos++
        this.group()
      } else this.pos++
    }
    this.pos++
    if (!plain) return null
    const inner = new Reader(`${text.slice(start, this.pos)}`)
    return inner.string()
  }

  /** Steps over a bracketed group, with all that is nested in it. */
  group() {
    const { text } = this
    const start = this.pos
    const close = CLOSERS[text[this.pos++]]
    for (;;) {
      this.space()
      const char = text[this.pos]
      if (char === undefined) this.fail(start, `this ${text[start]} is never closed with ${close}.`)
      if (char === close) {
        this.pos++
        return
      }
      this.step()
    }
  }

  /** Steps over one piece of an expression. */
  step() {
    const char = this.text[this.pos]
    if (char === '"' || char === "'") this.string()
    else if (char === '`') this.template()
    else if (char in CLOSERS) this.inside(() => this.group())
    else this.pos++
  }

  /** The rest of a value that is not a literal, up to the comma or bracket that ends it. */
  raw(start) {
    for (;;) {
      this.space()
      const char = this.text[this.pos]
      if (char === undefined || char === ',' || char === ')' || char === ']' || char === '}') break
      this.step()
    }
    return { type: 'raw', text: this.text.slice(start, this.pos).trim() }
  }

  value() {
    this.space()
    const start = this.pos
    const node = this.literal()
    this.space()
    const next = this.text[this.pos]
    // "a" + b or [1, 2].join(): a literal that is part of an expression.
    if (
      node &&
      (next === undefined || next === ',' || next === ']' || next === '}' || next === ')')
    ) {
      return node
    }
    const rest = this.raw(start)
    if (rest.text === '') this.fail(start, 'a value is expected here.')
    return rest
  }

  literal() {
    const { text } = this
    const char = text[this.pos]
    if (char === '{') return this.inside(() => this.object())
    if (char === '[') return this.inside(() => this.array())
    if (char === '"' || char === "'") return { type: 'string', value: this.string() }
    if (char === '`') {
      const value = this.template()
      return value === null ? null : { type: 'string', value }
    }
    const number = /^-?(0x[0-9a-f]+|(\d+\.?\d*|\.\d+)(e[+-]?\d+)?)(?![\w$])/i.exec(
      text.slice(this.pos),
    )
    if (number) {
      this.pos += number[0].length
      return { type: 'number', value: number[0] }
    }
    const word = /^(true|false|null)(?![\w$])/.exec(text.slice(this.pos))
    if (!word) return null
    this.pos += word[0].length
    const [type, value] = WORDS[word[0]]
    return { type, value }
  }

  array() {
    const start = this.pos++
    const items = []
    for (;;) {
      this.space()
      const char = this.text[this.pos]
      if (char === undefined || char === '}' || char === ')') {
        this.fail(start, 'this [ is never closed with ].')
      }
      if (char === ']') break
      if (char === ',') this.pos++
      else items.push(this.value())
    }
    this.pos++
    return { type: 'array', items }
  }

  object() {
    const { text } = this
    const start = this.pos++
    const members = []
    for (;;) {
      this.space()
      const char = text[this.pos]
      if (char === undefined || char === ']' || char === ')') {
        this.fail(start, 'this { is never closed with }.')
      }
      if (char === '}') break
      if (char === ',') {
        this.pos++
        continue
      }
      const at = this.pos
      let key = null
      if (char === '"' || char === "'") key = this.string()
      else {
        const name = /^[\w$]+/.exec(text.slice(this.pos))
        if (name) {
          key = name[0]
          this.pos += key.length
        }
      }
      this.space()
      if (key !== null && text[this.pos] === ':') {
        this.pos++
        members.push({ key, value: this.value() })
      } else {
        // A spread, a computed key, a method or a shorthand name: kept as it is written.
        this.pos = at
        members.push({ key: null, value: this.raw(at) })
      }
    }
    this.pos++
    return { type: 'object', members }
  }
}

/** Reads the value that starts at `offset`. */
export function readJsValue(text, offset = 0) {
  const reader = new Reader(text)
  reader.pos = offset
  return reader.value()
}

const NOT_FOUND = 'No config object was found. Paste the config file, or the object it exports.'

/**
 * The object a config file exports: after module.exports = or export default,
 * directly, inside a call such as defineConfig({…}), or through a variable.
 * A file that is only the object works too.
 */
export function readConfigObject(text) {
  if (text.trim() === '') throw new ToolError('There is no config to read.')
  const reader = new Reader(text)
  const objectAt = (offset) => {
    reader.pos = offset
    reader.space()
    // defineConfig({ … }) and withPlugin({ … }) wrap the object in a call.
    const call = /^[\w$.]+\s*\(/.exec(text.slice(reader.pos))
    if (call) {
      reader.pos += call[0].length
      reader.space()
    }
    if (text[reader.pos] !== '{') return null
    return reader.object()
  }
  // The first declaration of the name that holds an object.
  const declared = (name) => {
    const pattern = new RegExp(
      `\\b(?:const|let|var)\\s+${name.replace(/\$/g, '\\$')}\\b[^=]*=`,
      'g',
    )
    for (const found of text.matchAll(pattern)) {
      const node = objectAt(found.index + found[0].length)
      if (node) return node
    }
    return null
  }
  const exported = /\bmodule\.exports\s*=|\bexport\s+default\b/.exec(text)
  if (exported) {
    const after = exported.index + exported[0].length
    const name = /^\s*([A-Za-z_$][\w$]*)\s*(;|$|\n|satisfies\b|as\b)/.exec(text.slice(after))
    const node = name ? declared(name[1]) : objectAt(after)
    if (node) return node
  }
  const node = objectAt(0) ?? declared('[A-Za-z_$][\\w$]*')
  if (!node) throw new ToolError(NOT_FOUND)
  return node
}
