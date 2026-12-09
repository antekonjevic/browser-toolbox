// The words of shell commands, for the tools that read or write a command line.
import { lineColumn } from './json.js'
import { ToolError } from '#toolkit/tool-error.js'

function fail(text, offset, message) {
  const { line, column } = lineColumn(text, offset)
  throw new ToolError(`Line ${line}, column ${column}: ${message}`)
}

/**
 * Splits shell text into commands, each a list of words. Quotes and
 * backslashes are read as a POSIX shell reads them, a line can go on after a
 * backslash (or the ` of PowerShell and the ^ of cmd), and # starts a comment.
 * $VAR, ${VAR} and $(…) stay as written. A dollar sign the shell would not
 * expand, in single quotes or after a backslash, is written as `literalDollar`.
 */
export function shellCommands(text, { literalDollar = '$' } = {}) {
  const commands = []
  let words = []
  let word = null
  let pos = 0
  const add = (piece) => {
    word = (word ?? '') + piece
  }
  const endWord = () => {
    if (word !== null) words.push(word)
    word = null
  }
  const endCommand = () => {
    endWord()
    if (words.length) commands.push(words)
    words = []
  }
  const literal = (piece) => piece.replace(/\$/g, () => literalDollar)
  const lineEnd = (at) => /^[ \t]*\r?\n/.exec(text.slice(at))

  while (pos < text.length) {
    const char = text[pos]
    const next = text[pos + 1]
    if ((char === '\\' || char === '`' || char === '^') && lineEnd(pos + 1)) {
      pos += 1 + lineEnd(pos + 1)[0].length
    } else if (char === '\n') {
      endCommand()
      pos++
    } else if (/\s/.test(char)) {
      endWord()
      pos++
    } else if (char === '#' && word === null) {
      const end = text.indexOf('\n', pos)
      pos = end === -1 ? text.length : end
    } else if (char === "'") {
      const end = text.indexOf("'", pos + 1)
      if (end === -1) fail(text, pos, "this quote is never closed with '.")
      add(literal(text.slice(pos + 1, end)))
      pos = end + 1
    } else if (char === '"') {
      const start = pos++
      add('')
      for (;;) {
        if (pos >= text.length) fail(text, start, 'this quote is never closed with ".')
        if (text[pos] === '"') break
        if (text[pos] === '\\' && /[$`"\\\n]/.test(text[pos + 1] ?? '')) {
          if (text[pos + 1] !== '\n') add(literal(text[pos + 1]))
          pos += 2
        } else add(text[pos++])
      }
      pos++
    } else if (char === '\\') {
      add(literal(next ?? ''))
      pos += 2
    } else if (char === '$' && next === '(') {
      // $(pwd) is one piece of a word, spaces and all.
      let depth = 0
      const start = pos++
      do {
        if (text[pos] === '(') depth++
        if (text[pos] === ')') depth--
        pos++
      } while (depth > 0 && pos < text.length)
      add(text.slice(start, pos))
    } else if (char === ';' || char === '|' || char === '&') {
      endCommand()
      pos++
    } else {
      add(char)
      pos++
    }
  }
  endCommand()
  return commands
}

/** A word as a POSIX shell needs it written: in single quotes unless it is plain. */
export function shellQuote(word) {
  if (/^[\w@%+=:,./-]+$/.test(word)) return word
  return `'${word.replace(/'/g, "'\\''")}'`
}
