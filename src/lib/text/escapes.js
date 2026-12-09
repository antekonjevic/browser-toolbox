// Escaping text for JSON, SQL, the shell and regular expressions, and reading
// escaped text back.
import { ToolError } from '#toolkit/tool-error.js'

const hex = (code, width) => code.toString(16).padStart(width, '0')
const unit = (code) => `\\u${hex(code, 4)}`

/**
 * Text as the inside of a JSON string. `ascii` also writes every character
 * outside ASCII as \u escapes; `quotes` adds the double quotes around it.
 */
export function jsonEscape(text, { quotes = false, ascii = false } = {}) {
  let out = JSON.stringify(text).slice(1, -1)
  if (ascii) {
    out = out.replace(/[^\0-\u{7f}]/gu, (char) =>
      Array.from({ length: char.length }, (_, i) => unit(char.charCodeAt(i))).join(''),
    )
  }
  return quotes ? `"${out}"` : out
}

/** Reads the inside of a JSON string, with or without the quotes around it. */
export function jsonUnescape(text) {
  const trimmed = text.trim()
  const quoted = trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')
  const inside = quoted ? trimmed.slice(1, -1) : text
  // Bare quotes and real line breaks are not allowed inside a JSON string, but
  // what they mean is clear, so they are let through.
  let fixed = ''
  for (let i = 0; i < inside.length; i++) {
    const char = inside[i]
    if (char === '\\') fixed += char + (inside[++i] ?? '')
    else if (char === '"') fixed += '\\"'
    else if (char < ' ') fixed += unit(char.charCodeAt(0))
    else fixed += char
  }
  try {
    return JSON.parse(`"${fixed}"`)
  } catch {
    throw new ToolError(
      'This has a backslash that JSON does not understand. JSON knows \\" \\\\ \\/ \\b \\f \\n \\r \\t and \\u with four hex digits.',
    )
  }
}

export const SQL_DIALECT_FIELD = {
  id: 'dialect',
  type: 'select',
  label: 'Rules',
  data: [
    { value: 'standard', label: 'Standard SQL (quotes doubled)' },
    { value: 'mysql', label: 'MySQL (backslash escapes)' },
    { value: 'postgres', label: "PostgreSQL E'…' string" },
  ],
  default: 'standard',
}

const MYSQL = {
  '\0': '\\0',
  '\n': '\\n',
  '\r': '\\r',
  '\\': '\\\\',
  "'": "\\'",
  '"': '\\"',
  '\u{1a}': '\\Z',
}
const POSTGRES = {
  '\\': '\\\\',
  "'": "''",
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
  '\b': '\\b',
  '\f': '\\f',
}

/** Text as a SQL string literal, by the rules of a dialect. `quotes` adds the quotes around it. */
export function sqlEscape(text, { dialect = 'standard', quotes = true } = {}) {
  if (/\0/.test(text) && dialect !== 'mysql') {
    throw new ToolError('This text has a NUL character, which only MySQL can hold in a string.')
  }
  const out = {
    standard: () => text.replace(/'/g, "''"),
    mysql: () => text.replace(/[^]/g, (char) => MYSQL[char] ?? char),
    postgres: () => text.replace(/[\\'\n\r\t\b\f]/g, (char) => POSTGRES[char]),
  }[dialect]()
  if (!quotes) return out
  return dialect === 'postgres' ? `E'${out}'` : `'${out}'`
}

const BACKSLASHED = { 0: '\0', n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', Z: '\u{1a}' }

/** Reads a SQL string literal back, with or without the quotes around it. */
export function sqlUnescape(text, { dialect = 'standard' } = {}) {
  const trimmed = text.trim()
  // E'…' (PostgreSQL), N'…' (SQL Server) and plain quotes.
  const quoted = /^[EeNn]?'([^]*)'$/.exec(trimmed)
  const inside = quoted ? quoted[1] : text
  if (dialect === 'standard') return inside.replace(/''/g, "'")
  return inside.replace(
    /''|\\(x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{4}|[0-7]{1,3}|[^])/g,
    (match, escape) => {
      if (match === "''") return "'"
      if (dialect === 'postgres') {
        if (/^[xu]./.test(escape)) return String.fromCodePoint(parseInt(escape.slice(1), 16))
        if (/^[0-7]/.test(escape)) return String.fromCodePoint(parseInt(escape, 8))
      }
      // MySQL keeps the backslash before % and _, for LIKE.
      if (dialect === 'mysql' && /^[%_]/.test(escape)) return match
      const known = dialect === 'mysql' ? '0nrtbZ' : 'nrtbf'
      const first = escape[0]
      return (known.includes(first) ? BACKSLASHED[first] : first) + escape.slice(1)
    },
  )
}

export const SHELL_STYLE_FIELD = {
  id: 'style',
  type: 'select',
  label: 'Write for',
  data: [
    { value: 'single', label: "sh, Bash, Zsh: single quotes ('…')" },
    { value: 'double', label: 'sh, Bash, Zsh: double quotes ("…")' },
    { value: 'ansi', label: "Bash, Zsh: $'…' with \\n for line breaks" },
    { value: 'powershell', label: "PowerShell: single quotes ('…')" },
  ],
  default: 'single',
}

const ANSI = { '\n': '\\n', '\t': '\\t', '\r': '\\r', '\\': '\\\\', "'": "\\'" }
const ANSI_READ = {
  n: '\n',
  t: '\t',
  r: '\r',
  a: '\u{7}',
  b: '\b',
  e: '\u{1b}',
  E: '\u{1b}',
  f: '\f',
  v: '\v',
}

/** Text as one word of a command line, quoted so the shell passes it on unchanged. */
export function shellEscape(text, style = 'single') {
  if (text.includes('\0')) {
    throw new ToolError('This text has a NUL character, which a command line cannot hold.')
  }
  switch (style) {
    case 'double':
      return `"${text.replace(/[\\"$`]/g, '\\$&')}"`
    case 'ansi':
      return `$'${text.replace(/[^]/g, (char) => {
        const control = char < ' ' || char === '\u{7f}'
        return ANSI[char] ?? (control ? `\\x${hex(char.charCodeAt(0), 2)}` : char)
      })}'`
    case 'powershell':
      return `'${text.replace(/'/g, "''")}'`
    default:
      // The only character single quotes cannot hold is the single quote itself.
      return `'${text.replace(/'/g, "'\\''")}'`
  }
}

function ansiRead(text, start, fail) {
  let out = ''
  let pos = start
  for (;;) {
    if (pos >= text.length) fail()
    const char = text[pos]
    if (char === "'") return { out, pos: pos + 1 }
    if (char !== '\\') {
      out += char
      pos++
      continue
    }
    const rest = text.slice(pos + 1)
    const code =
      /^x([0-9a-fA-F]{1,2})/.exec(rest) ??
      /^u([0-9a-fA-F]{1,4})/.exec(rest) ??
      /^U([0-9a-fA-F]{1,8})/.exec(rest)
    const octal = /^[0-7]{1,3}/.exec(rest)
    if (code && parseInt(code[1], 16) <= 0x10ffff) {
      out += String.fromCodePoint(parseInt(code[1], 16))
      pos += 1 + code[0].length
    } else if (octal) {
      out += String.fromCodePoint(parseInt(octal[0], 8))
      pos += 1 + octal[0].length
    } else {
      // Anything else stands for itself: \\ \' \" and the like.
      out += ANSI_READ[rest[0]] ?? rest[0] ?? ''
      pos += 2
    }
  }
}

/**
 * The words a POSIX shell (or PowerShell) would make of a piece of command
 * line: quotes and backslashes are taken away as the shell does. Variables
 * ($HOME) stay as written.
 */
export function shellWords(text, style = 'posix') {
  const powershell = style === 'powershell'
  const words = []
  let word = null
  let pos = 0
  const add = (piece) => {
    word = (word ?? '') + piece
  }
  const unclosed = (quote) => () => {
    throw new ToolError(`A ${quote} quote is opened but never closed.`)
  }
  while (pos < text.length) {
    const char = text[pos]
    if (/\s/.test(char)) {
      if (word !== null) words.push(word)
      word = null
      pos++
    } else if (char === "'") {
      let end = text.indexOf("'", pos + 1)
      let inside = ''
      // PowerShell writes a single quote inside single quotes by doubling it.
      while (powershell && end !== -1 && text[end + 1] === "'") {
        inside += `${text.slice(pos + 1, end)}'`
        pos = end + 1
        end = text.indexOf("'", pos + 1)
      }
      if (end === -1) unclosed('single')()
      add(inside + text.slice(pos + 1, end))
      pos = end + 1
    } else if (char === '$' && text[pos + 1] === "'" && !powershell) {
      const read = ansiRead(text, pos + 2, unclosed('single'))
      add(read.out)
      pos = read.pos
    } else if (char === '"') {
      const escape = powershell ? '`' : '\\'
      add('')
      pos++
      for (;;) {
        if (pos >= text.length) unclosed('double')()
        const next = text[pos + 1] ?? ''
        if (text[pos] === '"' && powershell && next === '"') {
          add('"')
          pos += 2
        } else if (text[pos] === '"') break
        else if (text[pos] === escape && powershell) {
          add({ n: '\n', t: '\t', r: '\r', 0: '\0' }[next] ?? next)
          pos += 2
        } else if (text[pos] === escape && /[$`"\\\n]/.test(next)) {
          // In double quotes a backslash only counts before these.
          if (next !== '\n') add(next)
          pos += 2
        } else add(text[pos++])
      }
      pos++
    } else if (char === (powershell ? '`' : '\\')) {
      // A backslash before a line break joins the two lines.
      if (text[pos + 1] !== '\n') add(text[pos + 1] ?? '')
      pos += 2
    } else {
      add(char)
      pos++
    }
  }
  if (word !== null) words.push(word)
  return words
}

// What has a meaning in a pattern, in every common flavor.
const REGEX_SPECIAL = /[\\^$.*+?()[\]{}|]/g

/** Text as a pattern that matches exactly that text. */
export function regexEscape(text, { slash = true, breaks = true } = {}) {
  let out = text.replace(REGEX_SPECIAL, '\\$&')
  if (slash) out = out.replace(/\//g, '\\/')
  if (breaks) {
    out = out.replace(
      /[\n\r\t\f\v]/g,
      (char) => ({ '\n': '\\n', '\r': '\\r', '\t': '\\t', '\f': '\\f', '\v': '\\v' })[char],
    )
  }
  return out
}

const REGEX_READ = { n: '\n', r: '\r', t: '\t', f: '\f', v: '\v', 0: '\0' }

/** The text an escaped pattern matches. Refuses escapes that stand for a class of characters. */
export function regexUnescape(text) {
  return text.replace(
    /\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|u\{[0-9a-fA-F]{1,6}\}|[^])/g,
    (match, escape) => {
      if (/^[xu]./.test(escape)) {
        const code = parseInt(escape.replace(/[xu{}]/g, ''), 16)
        if (code > 0x10ffff) {
          throw new ToolError(`\\${escape} is past the last character there is, U+10FFFF.`)
        }
        return String.fromCodePoint(code)
      }
      if (escape in REGEX_READ) return REGEX_READ[escape]
      if (/[a-zA-Z1-9]/.test(escape)) {
        throw new ToolError(
          `\\${escape} is not an escaped character: it stands for something else in a pattern (a class, a boundary or a group), so this is more than escaped text.`,
        )
      }
      return escape
    },
  )
}
