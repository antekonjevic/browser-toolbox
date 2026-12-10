// CSS formatting and minifying. A tokenizer keeps strings, url() and
// comments whole, so whitespace changes never reach inside them; a small
// tree of rules, declarations and comments drives the layout.
import { lineColumn } from '#lib/data/json.js'
import { ToolError } from '#toolkit/tool-error.js'

function fail(text, offset, message) {
  const { line, column } = lineColumn(text, offset)
  throw new ToolError(`Line ${line}, column ${column}: ${message}`)
}

/** Tokens: { type: 'space' | 'comment' | 'string' | 'url' | 'char' | 'word', value, start }. */
export function tokenizeCss(text) {
  const tokens = []
  let pos = 0
  while (pos < text.length) {
    const start = pos
    const char = text[pos]
    if (/\s/.test(char)) {
      while (pos < text.length && /\s/.test(text[pos])) pos++
      tokens.push({ type: 'space', value: ' ', start })
    } else if (text.startsWith('/*', pos)) {
      const end = text.indexOf('*/', pos + 2)
      if (end === -1) fail(text, start, 'this comment is never closed with */.')
      pos = end + 2
      tokens.push({ type: 'comment', value: text.slice(start, pos), start })
    } else if (char === '"' || char === "'") {
      pos++
      while (text[pos] !== char) {
        if (pos >= text.length || text[pos] === '\n')
          fail(text, start, `this string is never closed with ${char}.`)
        pos += text[pos] === '\\' ? 2 : 1
      }
      pos++
      tokens.push({ type: 'string', value: text.slice(start, pos), start })
    } else if (/^url\(\s*[^\s"')]/i.test(text.slice(pos, pos + 6))) {
      // An unquoted url(…) is one token: it may hold // or ;.
      const end = text.indexOf(')', pos)
      if (end === -1) fail(text, start, 'this url( is never closed with ).')
      pos = end + 1
      tokens.push({
        type: 'url',
        value: text
          .slice(start, pos)
          .replace(/\(\s+/, '(')
          .replace(/\s+\)$/, ')'),
        start,
      })
    } else if (text.startsWith('~=', pos)) {
      // The attribute operator [title~=word], not the ~ combinator.
      pos += 2
      tokens.push({ type: 'word', value: '~=', start })
    } else if ('{}:;,()[]>~+!'.includes(char)) {
      pos++
      tokens.push({ type: 'char', value: char, start })
    } else {
      while (
        pos < text.length &&
        !/[\s{}:;,()[\]>~+!"'/]/.test(text[pos]) &&
        !text.startsWith('url(', pos)
      ) {
        pos += text[pos] === '\\' ? 2 : 1
      }
      // A lone / (as in font: 12px/1.5) is a word of its own.
      if (pos === start) pos++
      tokens.push({ type: 'word', value: text.slice(start, pos), start })
    }
  }
  return tokens
}

/**
 * The tree: a list of { type: 'rule', prelude, children, start },
 * { type: 'declaration', tokens } (also used for @import …;) and
 * { type: 'comment', value }.
 */
const MAX_DEPTH = 200

export function parseCss(text) {
  if (text.trim() === '') throw new ToolError('There is no CSS to read.')
  const tokens = tokenizeCss(text)
  let pos = 0
  const block = (opener, depth) => {
    // Deeper than anyone writes; without a limit, the nesting of a hostile
    // text would use up the stack here and in everything that walks the result.
    if (depth > MAX_DEPTH) {
      fail(text, opener.start, `this { is nested more than ${MAX_DEPTH} levels deep.`)
    }
    const items = []
    let current = []
    const flush = () => {
      // A comment before any content became an item of its own, so all that
      // can be left here without a declaration is whitespace.
      if (current.some((token) => token.type !== 'space')) {
        items.push({ type: 'declaration', tokens: current })
      }
      current = []
    }
    while (pos < tokens.length) {
      const token = tokens[pos++]
      if (token.type === 'comment' && current.every((t) => t.type === 'space')) {
        items.push({ type: 'comment', value: token.value })
        current = []
      } else if (token.value === '{' && token.type === 'char') {
        items.push({
          type: 'rule',
          prelude: current,
          children: block(token, depth + 1),
          start: token.start,
        })
        current = []
      } else if (token.value === '}' && token.type === 'char') {
        if (!opener) fail(text, token.start, 'this } closes nothing.')
        flush()
        return items
      } else if (token.value === ';' && token.type === 'char') flush()
      else current.push(token)
    }
    if (opener) fail(text, opener.start, 'this { is never closed with }.')
    flush()
    return items
  }
  return block(null, 0)
}

// Characters that need no space before them, and after them. A space before (
// or [ must stay: "and (min-width…)" is not "and(…)", which would be a
// function, and "a [href]" is not "a[href]".
const NO_SPACE_BEFORE = new Set(['{', '}', ';', ',', '>', '~', ')', ']', '!'])
const NO_SPACE_AFTER = new Set(['{', '}', ';', ',', '>', '~', '(', '[', ':'])
const COMBINATORS = new Set(['>', '~', '+'])
const OPENERS = new Set(['(', ','])

const isChar = (token, chars) => token?.type === 'char' && chars.has(token.value)
const is = (token, char) => token?.type === 'char' && token.value === char

/**
 * Tokens as text. `minify` keeps only the spaces CSS needs; the formatter
 * also drops the others, then adds spaces for reading: around combinators,
 * after commas, after "property:" and media-feature colons, before
 * !important. `context` is 'selector', 'at-rule' or 'declaration'.
 */
function join(tokens, { minify, context }) {
  // Each token, with whether whitespace came before it.
  const parts = []
  let spaced = false
  let dropped = false
  for (const token of tokens) {
    if (token.type === 'space') spaced = true
    else if (token.type === 'comment' && minify) dropped = true
    else {
      // A comment separates tokens: 1px/**/2px must not become 1px2px.
      const glued = dropped && parts.at(-1)?.token.type === 'word' && token.type === 'word'
      parts.push({ token, spaced: (spaced || glued) && parts.length > 0 })
      spaced = false
      dropped = false
    }
  }
  const declaration = context === 'declaration'
  // A custom property's value is handed on to var() as written, spacing and
  // all, so only the space after its colon may go.
  const custom = declaration && parts[0]?.token.value.startsWith('--')
  let colon = -1
  let depth = 0
  let out = ''
  parts.forEach(({ token, spaced }, i) => {
    const prev = parts[i - 1]?.token
    const inValue = declaration && colon !== -1
    const sign = is(prev, '+') && (i === 1 || isChar(parts[i - 2].token, OPENERS))
    const keep =
      spaced &&
      !(declaration && colon === -1 && is(token, ':')) &&
      (custom && inValue
        ? colon !== i - 1
        : !isChar(prev, NO_SPACE_AFTER) &&
          !isChar(token, NO_SPACE_BEFORE) &&
          !(context === 'selector' && (is(prev, '+') || is(token, '+'))))
    const wanted =
      !minify &&
      i > 0 &&
      (context === 'selector'
        ? (isChar(token, COMBINATORS) && !isChar(prev, OPENERS)) ||
          (isChar(prev, COMBINATORS) && !sign) ||
          is(prev, ',')
        : context === 'declaration'
          ? colon === i - 1 || is(token, '!') || (is(prev, ',') && !custom)
          : is(prev, ',') || (is(prev, ':') && depth > 0))
    if (keep || wanted) out += ' '
    out += token.value
    if (declaration && colon === -1 && is(token, ':')) colon = i
    if (is(token, '(')) depth++
    if (is(token, ')')) depth--
  })
  return out
}

const preludeContext = (prelude) =>
  prelude.find((token) => token.type !== 'space')?.value.startsWith('@') ? 'at-rule' : 'selector'

/** Splits a selector list at its top-level commas (not inside :is(a, b)). */
function selectors(prelude) {
  const groups = [[]]
  let depth = 0
  for (const token of prelude) {
    if (token.value === '(') depth++
    if (token.value === ')') depth--
    if (token.type === 'char' && token.value === ',' && depth === 0) groups.push([])
    else groups.at(-1).push(token)
  }
  return groups.map((group) => join(group, { minify: false, context: 'selector' }).trim())
}

export function minifyCss(text) {
  const write = (items) =>
    items
      .map((item) => {
        // Comments that start with /*! hold licences, which must stay.
        if (item.type === 'comment') return item.value.startsWith('/*!') ? item.value : ''
        if (item.type === 'declaration')
          return join(item.tokens, { minify: true, context: 'declaration' })
        return `${join(item.prelude, { minify: true, context: preludeContext(item.prelude) })}{${write(item.children)}}`
      })
      .filter(Boolean)
      .map((part, i, all) =>
        i < all.length - 1 && !part.endsWith('}') && !part.startsWith('/*') ? `${part};` : part,
      )
      .join('')
  return write(parseCss(text))
}

export function formatCss(text, unit = '  ') {
  const write = (items, depth) => {
    const indent = unit.repeat(depth)
    const blocks = []
    for (const item of items) {
      if (item.type === 'comment') blocks.push({ text: indent + item.value, rule: false })
      else if (item.type === 'declaration') {
        blocks.push({
          text: `${indent}${join(item.tokens, { minify: false, context: 'declaration' }).trim()};`,
          rule: false,
        })
      } else {
        const head =
          preludeContext(item.prelude) === 'at-rule'
            ? join(item.prelude, { minify: false, context: 'at-rule' }).trim()
            : selectors(item.prelude).join(`,\n${indent}`)
        const body = write(item.children, depth + 1)
        blocks.push({
          text: `${indent}${head} {${body ? `\n${body}\n${indent}` : ''}}`,
          rule: true,
        })
      }
    }
    // A blank line before and after each rule; declarations and comments stay together.
    return blocks
      .map((block, i) =>
        i > 0 && (block.rule || blocks[i - 1].rule) ? `\n${block.text}` : block.text,
      )
      .join('\n')
  }
  return write(parseCss(text), 0)
}

/**
 * The tree in the form the converters use. Lists of:
 *   { type: 'rule', atRule, head, selectors, children }
 *     head is the text before the block; selectors is empty for an at-rule
 *   { type: 'declaration', property, value }  the value includes !important
 *   { type: 'statement', text }  an at-rule without a block, such as @import
 *   { type: 'comment', value }
 */
export function cssTree(text) {
  const convert = (items) =>
    items.map((item) => {
      if (item.type === 'comment') return item
      if (item.type === 'rule') {
        const atRule = preludeContext(item.prelude) === 'at-rule'
        const list = atRule ? [] : selectors(item.prelude)
        const head = atRule
          ? join(item.prelude, { minify: false, context: 'at-rule' }).trim()
          : list.join(', ')
        if (head === '') fail(text, item.start, 'this block has no selector before it.')
        return { type: 'rule', atRule, head, selectors: list, children: convert(item.children) }
      }
      const line = join(item.tokens, { minify: false, context: 'declaration' }).trim()
      if (line.startsWith('@')) return { type: 'statement', text: line }
      const colon = line.indexOf(':')
      if (colon < 1 || colon === line.length - 1) {
        const first = item.tokens.find((token) => token.type !== 'space')
        fail(
          text,
          first.start,
          `“${line}” is not a declaration: it needs a property, a colon and a value.`,
        )
      }
      const property = line.slice(0, colon).trim()
      return {
        type: 'declaration',
        property: property.startsWith('--') ? property : property.toLowerCase(),
        value: line.slice(colon + 1).trim(),
      }
    })
  return convert(parseCss(text))
}
