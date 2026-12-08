// JSON (RFC 8259) read into a tree that keeps each number and string exactly
// as written, so formatting never turns 1.0 into 1 or rounds a big integer.
// Errors name the line and column, with a hint for common mistakes.
import { ToolError } from '#toolkit/tool-error.js'

const MAX_DEPTH = 1000
const NUMBER = /-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y

/** Line and column (both from 1) of an offset in the text. */
export function lineColumn(text, offset) {
  const before = text.slice(0, offset)
  const line = before.split('\n').length
  return { line, column: offset - before.lastIndexOf('\n') }
}

class Parser {
  constructor(text) {
    this.text = text
    this.pos = text.charCodeAt(0) === 0xfeff ? 1 : 0
    this.duplicates = []
  }

  fail(message, offset = this.pos) {
    const { line, column } = lineColumn(this.text, offset)
    throw new ToolError(`Line ${line}, column ${column}: ${message}`)
  }

  skipSpace() {
    for (;;) {
      const char = this.text[this.pos]
      if (char === ' ' || char === '\t' || char === '\n' || char === '\r') this.pos++
      else if (
        char === '/' &&
        (this.text[this.pos + 1] === '/' || this.text[this.pos + 1] === '*')
      ) {
        this.fail('JSON has no comments.')
      } else return
    }
  }

  /** Describes what is at the current position, for messages. */
  found() {
    if (this.pos >= this.text.length) return 'the end of the text'
    const word = /^[A-Za-z_$][\w$]*/.exec(this.text.slice(this.pos, this.pos + 40))
    return word ? `“${word[0]}”` : `“${String.fromCodePoint(this.text.codePointAt(this.pos))}”`
  }

  value(depth) {
    if (depth > MAX_DEPTH) this.fail(`the JSON is nested more than ${MAX_DEPTH} levels deep.`)
    this.skipSpace()
    const char = this.text[this.pos]
    if (char === '{') return this.object(depth)
    if (char === '[') return this.array(depth)
    if (char === '"') return this.string()
    if (char === '-' || (char >= '0' && char <= '9')) return this.number()
    for (const raw of ['true', 'false', 'null']) {
      if (this.text.startsWith(raw, this.pos)) {
        this.pos += raw.length
        return { type: 'literal', raw }
      }
    }
    if (char === "'") this.fail('strings need double quotes ("), not single quotes.')
    if (char === '+' || char === '.') this.fail('a number must start with a digit or a minus sign.')
    const word = /^(NaN|Infinity|undefined)\b/.exec(this.text.slice(this.pos, this.pos + 10))
    if (word) this.fail(`${word[1]} is not a JSON value; use null or a string.`)
    this.fail(`expected a value, found ${this.found()}.`)
  }

  object(depth) {
    const start = this.pos++
    const members = []
    const seen = new Set()
    this.skipSpace()
    if (this.text[this.pos] === '}') {
      this.pos++
      return { type: 'object', members }
    }
    for (;;) {
      this.skipSpace()
      if (this.text[this.pos] !== '"') {
        if (this.text[this.pos] === '}') this.fail('a trailing comma is not allowed before }.')
        if (this.text[this.pos] === "'")
          this.fail('property names need double quotes ("), not single quotes.')
        if (this.pos >= this.text.length)
          this.fail(`the object that starts at ${this.where(start)} is not closed.`)
        this.fail(`expected a property name in double quotes, found ${this.found()}.`)
      }
      const keyStart = this.pos
      const key = this.string()
      if (seen.has(key.value))
        this.duplicates.push({ key: key.value, ...lineColumn(this.text, keyStart) })
      seen.add(key.value)
      this.skipSpace()
      if (this.text[this.pos] !== ':')
        this.fail(`expected : after the property name, found ${this.found()}.`)
      this.pos++
      members.push({ key, value: this.value(depth + 1) })
      this.skipSpace()
      const next = this.text[this.pos++]
      if (next === '}') return { type: 'object', members }
      if (next !== ',') {
        this.pos--
        if (this.pos >= this.text.length)
          this.fail(`the object that starts at ${this.where(start)} is not closed.`)
        this.fail(`expected , or } after a property value, found ${this.found()}.`)
      }
    }
  }

  array(depth) {
    const start = this.pos++
    const items = []
    this.skipSpace()
    if (this.text[this.pos] === ']') {
      this.pos++
      return { type: 'array', items }
    }
    for (;;) {
      this.skipSpace()
      if (this.text[this.pos] === ']' && items.length > 0)
        this.fail('a trailing comma is not allowed before ].')
      items.push(this.value(depth + 1))
      this.skipSpace()
      const next = this.text[this.pos++]
      if (next === ']') return { type: 'array', items }
      if (next !== ',') {
        this.pos--
        if (this.pos >= this.text.length)
          this.fail(`the array that starts at ${this.where(start)} is not closed.`)
        this.fail(`expected , or ] after an array item, found ${this.found()}.`)
      }
    }
  }

  where(offset) {
    const { line, column } = lineColumn(this.text, offset)
    return `line ${line}, column ${column}`
  }

  string() {
    const start = this.pos++
    let value = ''
    for (;;) {
      const char = this.text[this.pos]
      if (char === undefined)
        this.fail(`the string that starts at ${this.where(start)} is not closed.`)
      if (char === '"') break
      if (char < ' ') {
        this.fail(
          'line breaks, tabs and other control characters must be escaped in strings (\\n, \\t).',
        )
      }
      if (char === '\\') {
        const escape = this.text[this.pos + 1]
        if (escape === 'u') {
          const hex = this.text.slice(this.pos + 2, this.pos + 6)
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) this.fail('\\u must be followed by four hex digits.')
          value += String.fromCharCode(parseInt(hex, 16))
          this.pos += 6
          continue
        }
        const decoded = {
          '"': '"',
          '\\': '\\',
          '/': '/',
          b: '\b',
          f: '\f',
          n: '\n',
          r: '\r',
          t: '\t',
        }[escape]
        if (decoded === undefined) this.fail(`“\\${escape ?? ''}” is not a JSON escape.`)
        value += decoded
        this.pos += 2
        continue
      }
      value += char
      this.pos++
    }
    this.pos++
    return { type: 'string', value, raw: this.text.slice(start, this.pos) }
  }

  number() {
    NUMBER.lastIndex = this.pos
    const match = NUMBER.exec(this.text)
    if (!match) this.fail('a minus sign must be followed by a digit.')
    const after = this.text[this.pos + match[0].length]
    if (match[1] === '0' && after >= '0' && after <= '9') {
      this.fail('numbers cannot start with 0 (write 7, not 07).')
    }
    if (after === '.') this.fail('a digit must follow the decimal point.')
    if (after === 'e' || after === 'E') this.fail('a digit must follow the exponent e.')
    this.pos += match[0].length
    return { type: 'number', raw: match[0] }
  }

  document() {
    const value = this.value(0)
    this.skipSpace()
    if (this.pos < this.text.length) {
      if (this.text[this.pos] === ',')
        this.fail('there is more after the first JSON value; wrap several values in [ ].')
      this.fail(`unexpected text after the JSON value: ${this.found()}.`)
    }
    return value
  }
}

/**
 * Parses JSON into a tree of { type: 'object', members: [{ key, value }] },
 * { type: 'array', items }, { type: 'string', value, raw }, { type: 'number', raw }
 * and { type: 'literal', raw }. Also returns repeated keys as `duplicates`.
 */
export function parseJsonTree(text) {
  if (text.trim() === '') throw new ToolError('There is no JSON to read.')
  const parser = new Parser(text)
  return { tree: parser.document(), duplicates: parser.duplicates }
}

/** The JavaScript value of a tree. A "__proto__" key stays an ordinary key, as with JSON.parse. */
export function treeValue(node) {
  if (node.type === 'object') {
    return Object.fromEntries(node.members.map(({ key, value }) => [key.value, treeValue(value)]))
  }
  if (node.type === 'array') return node.items.map(treeValue)
  return leafValue(node)
}

/** Parses JSON to a JavaScript value, with the messages of parseJsonTree. */
export const readJson = (text) => treeValue(parseJsonTree(text).tree)

const INDENTS = { 2: '  ', 4: '    ', tab: '\t' }

/** The tree as text: indented with 2 or 4 spaces or a tab, or on one line when `indent` is 0. */
export function printJson(tree, indent = 2) {
  const unit = INDENTS[indent] ?? ''
  const print = (node, depth) => {
    if (node.type === 'object' || node.type === 'array') {
      const children =
        node.type === 'object'
          ? node.members.map(
              ({ key, value }) => `${key.raw}:${unit ? ' ' : ''}${print(value, depth + 1)}`,
            )
          : node.items.map((item) => print(item, depth + 1))
      const [open, close] = node.type === 'object' ? ['{', '}'] : ['[', ']']
      if (children.length === 0) return open + close
      if (!unit) return open + children.join(',') + close
      const inner = unit.repeat(depth + 1)
      return `${open}\n${inner}${children.join(`,\n${inner}`)}\n${unit.repeat(depth)}${close}`
    }
    return node.raw
  }
  return print(tree, 0)
}

/** The JavaScript value of a leaf (string, number or literal). */
export const leafValue = (node) => (node.type === 'string' ? node.value : JSON.parse(node.raw))

/** Turns a key into its JSON form. */
export const jsonKey = (key) => ({ type: 'string', value: key, raw: JSON.stringify(key) })

export const INDENT_FIELD = {
  id: 'indent',
  type: 'segmented',
  label: 'Indent',
  default: '2',
  data: [
    { value: '2', label: '2 spaces' },
    { value: '4', label: '4 spaces' },
    { value: 'tab', label: 'Tab' },
  ],
}
