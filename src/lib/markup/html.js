// HTML through htmlparser2, which reads the same way in the browser and in
// Node: formatting, plain text, tables and Markdown.
import { parseDocument } from 'htmlparser2'
import { ToolError } from '#toolkit/tool-error.js'

export const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
])

// Elements that sit inside a line of text.
export const INLINE = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'br',
  'button',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'i',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'mark',
  'output',
  'q',
  's',
  'samp',
  'select',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'var',
  'wbr',
])

// Whose content is shown exactly as written.
const VERBATIM = new Set(['pre', 'textarea', 'script', 'style'])

export const BOOLEAN_ATTRIBUTES = new Set([
  'allowfullscreen',
  'async',
  'autofocus',
  'autoplay',
  'checked',
  'controls',
  'default',
  'defer',
  'disabled',
  'formnovalidate',
  'hidden',
  'inert',
  'ismap',
  'itemscope',
  'loop',
  'multiple',
  'muted',
  'nomodule',
  'novalidate',
  'open',
  'playsinline',
  'readonly',
  'required',
  'reversed',
  'selected',
])

const isElement = (node) => node.type === 'tag' || node.type === 'script' || node.type === 'style'

/** Parses HTML. With `raw`, text and attribute values keep their entities as written. */
export function parseHtml(text, { raw = false } = {}) {
  if (text.trim() === '') throw new ToolError('There is no HTML to read.')
  return parseDocument(text, { decodeEntities: !raw })
}

// ---- Formatting ---------------------------------------------------------------

function attributes(node) {
  return Object.entries(node.attribs)
    .map(([name, value]) => {
      if (value === '' && BOOLEAN_ATTRIBUTES.has(name)) return ` ${name}`
      const quote = value.includes('"') ? "'" : '"'
      return ` ${name}=${quote}${value}${quote}`
    })
    .join('')
}

const collapse = (text) => text.replace(/\s+/g, ' ')

/** Everything inside a node on one line, whitespace collapsed (for inline content). */
function inline(node) {
  if (node.type === 'text') return collapse(node.data)
  if (node.type === 'comment') return `<!--${node.data}-->`
  if (node.type === 'directive') return `<${node.data}>`
  const open = `<${node.name}${attributes(node)}>`
  if (VOID.has(node.name)) return open
  return `${open}${node.children.map(inline).join('')}</${node.name}>`
}

const isInline = (node) =>
  node.type === 'text' ||
  (node.type === 'tag' && INLINE.has(node.name) && node.children.every(isInline))

/**
 * Re-indents HTML: block elements on their own lines, an element holding only
 * text and inline elements on one line, and pre, textarea, script and style
 * exactly as written.
 */
export function formatHtml(text, unit = '  ') {
  const document = parseHtml(text, { raw: true })
  const lines = []
  const write = (node, depth) => {
    const indent = unit.repeat(depth)
    if (node.type === 'text') {
      const content = collapse(node.data).trim()
      if (content) lines.push(indent + content)
      return
    }
    if (!isElement(node) || VOID.has(node.name)) {
      lines.push(indent + inline(node))
      return
    }
    const open = `<${node.name}${attributes(node)}>`
    const close = `</${node.name}>`
    if (VERBATIM.has(node.name)) {
      lines.push(
        indent + open + node.children.map((child) => child.data ?? inline(child)).join('') + close,
      )
      return
    }
    const children = node.children.filter(
      (child) => child.type !== 'text' || child.data.trim() !== '',
    )
    if (children.every(isInline)) {
      lines.push(indent + open + node.children.map(inline).join('').trim() + close)
      return
    }
    lines.push(indent + open)
    // Runs of text and inline elements stay together on one line.
    let run = []
    const flush = () => {
      const content = run.map(inline).join('').trim()
      if (content) lines.push(unit.repeat(depth + 1) + content)
      run = []
    }
    for (const child of node.children) {
      if (isInline(child)) run.push(child)
      else {
        flush()
        write(child, depth + 1)
      }
    }
    flush()
    lines.push(indent + close)
  }
  for (const child of document.children) write(child, 0)
  return lines.join('\n')
}

// ---- Plain text ---------------------------------------------------------------

const HIDDEN = new Set(['head', 'script', 'style', 'template', 'noscript', 'title'])
const BLOCK_BREAKS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'div',
  'dl',
  'dt',
  'dd',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'tr',
  'ul',
])
const PARAGRAPHS = new Set([
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'table',
  'ul',
  'ol',
  'hr',
])

/** The text of a node, whitespace collapsed, as a browser shows it in one line. */
export function textContent(node) {
  if (node.type === 'text') return node.data
  if (!node.children || (isElement(node) && HIDDEN.has(node.name))) return ''
  if (node.name === 'br') return '\n'
  if (node.name === 'img') return node.attribs.alt ?? ''
  return node.children.map(textContent).join('')
}

/**
 * HTML as readable plain text: paragraphs separated by blank lines, list
 * items with bullets or numbers, links followed by their address, table cells
 * separated by tabs, and pre blocks as written.
 */
export function htmlToText(text) {
  const document = parseHtml(text)
  // Pieces of text ({ text, pre }) and breaks ({ gap: 1 } a line, { gap: 2 } a blank line).
  const out = []
  const gap = (size) => out.push({ gap: size })
  const say = (piece, pre = false) => out.push({ text: piece, pre })
  const walk = (node, context) => {
    if (node.type === 'text') return say(node.data, context.pre)
    if (!isElement(node) || HIDDEN.has(node.name)) return
    const name = node.name
    if (name === 'br') return gap(1)
    if (name === 'img') return say(node.attribs.alt ?? '')
    if (name === 'hr') {
      gap(2)
      say('———')
      return gap(2)
    }
    // A list inside a list item starts on the next line, not after a blank one.
    const nested = (name === 'ul' || name === 'ol') && context.depth > 0
    const around = PARAGRAPHS.has(name) && !nested ? 2 : BLOCK_BREAKS.has(name) ? 1 : 0
    if (around) gap(around)
    let inner = context
    if (name === 'li') {
      const marker = context.list?.ordered ? `${context.list.next++}. ` : '- '
      say('  '.repeat(Math.max(0, context.depth - 1)) + marker, true)
    } else if (name === 'ul' || name === 'ol') {
      const next = Number(node.attribs.start ?? 1)
      inner = { ...context, depth: context.depth + 1, list: { ordered: name === 'ol', next } }
    } else if (name === 'pre') inner = { ...context, pre: true }
    let cells = 0
    for (const child of node.children) {
      if (name === 'tr' && isElement(child) && cells++ > 0) say('\t', true)
      walk(child, inner)
    }
    const href = name === 'a' ? node.attribs.href : undefined
    if (href && !href.startsWith('#') && collapse(textContent(node)).trim() !== href)
      say(` (${href})`)
    if (around) gap(around)
  }
  for (const child of document.children) walk(child, { depth: 0 })

  // Join: breaks become line breaks; outside pre, spaces collapse and lines are trimmed.
  let result = ''
  let pending = 0
  for (const piece of out) {
    if (piece.gap) {
      pending = Math.max(pending, piece.gap)
      continue
    }
    let content = piece.pre ? piece.text : collapse(piece.text)
    // Whitespace between blocks is not content.
    const atLineStart = result === '' || result.endsWith('\n')
    if (content === '' || (!piece.pre && content === ' ' && (pending || atLineStart))) continue
    if (pending && result !== '') result = result.replace(/ +$/, '') + '\n'.repeat(pending)
    if (!piece.pre && (pending || atLineStart || result.endsWith(' '))) {
      content = content.replace(/^ +/, '')
    }
    result += content
    pending = 0
  }
  return result.replace(/ +$/gm, '').trim()
}

// ---- Tables -------------------------------------------------------------------

const findAll = (node, name) =>
  (node.children ?? []).flatMap((child) =>
    isElement(child) && child.name === name ? [child] : findAll(child, name),
  )

/**
 * The cells of a table as rows of text, with colspan and rowspan filled in.
 * `header` is true when the first row is made of th cells or sits in thead.
 */
export function tableGrid(table) {
  // Rows of this table only, not of tables nested in its cells.
  const rows = []
  const collect = (node, inHead) => {
    for (const child of node.children) {
      if (!isElement(child)) continue
      if (child.name === 'tr') rows.push({ node: child, inHead })
      else if (['thead', 'tbody', 'tfoot'].includes(child.name))
        collect(child, child.name === 'thead')
    }
  }
  collect(table, false)
  const grid = []
  rows.forEach(({ node }, r) => {
    grid[r] ??= []
    let c = 0
    for (const cell of node.children.filter(
      (child) => isElement(child) && (child.name === 'td' || child.name === 'th'),
    )) {
      while (grid[r][c] !== undefined) c++
      const value = collapse(textContent(cell)).trim()
      const colspan = Math.min(Math.max(Number(cell.attribs.colspan) || 1, 1), 1000)
      const rowspan = Math.min(Math.max(Number(cell.attribs.rowspan) || 1, 1), rows.length - r)
      for (let dr = 0; dr < rowspan; dr++) {
        grid[r + dr] ??= []
        for (let dc = 0; dc < colspan; dc++) grid[r + dr][c + dc] = value
      }
      c += colspan
    }
  })
  const width = Math.max(0, ...grid.map((row) => row.length))
  const cells = grid.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? ''))
  const first = rows[0]?.node
  const header =
    rows[0]?.inHead ||
    (first !== undefined && first.children.filter(isElement).every((cell) => cell.name === 'th'))
  return { cells, header: Boolean(header) && cells.length > 0 }
}

export const TABLE_FIELD = {
  id: 'table',
  type: 'number',
  label: 'Table number',
  default: 1,
  min: 1,
  max: 1000,
  integer: true,
}

/** The table-th table in the HTML (counting from 1). */
export function pickTable(text, number) {
  const tables = findAll(parseHtml(text), 'table')
  if (tables.length === 0) throw new ToolError('There is no <table> in this HTML.')
  if (number > tables.length) {
    throw new ToolError(
      `There ${tables.length === 1 ? 'is only 1 table' : `are only ${tables.length} tables`} in this HTML.`,
    )
  }
  const grid = tableGrid(tables[number - 1])
  if (grid.cells.length === 0) throw new ToolError('This table has no rows.')
  return grid
}
