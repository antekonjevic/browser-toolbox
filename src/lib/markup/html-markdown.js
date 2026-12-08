// HTML to Markdown (CommonMark with GitHub tables and strikethrough).
import { parseHtml, tableGrid } from './html.js'

const HEADINGS = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 }
const SKIP = new Set(['head', 'script', 'style', 'template', 'noscript', 'title'])
// Containers whose content is simply carried over.
const TRANSPARENT = new Set([
  'html',
  'body',
  'div',
  'section',
  'article',
  'main',
  'header',
  'footer',
  'nav',
  'aside',
  'figure',
  'form',
  'fieldset',
  'details',
  'center',
])
const BLOCKS = new Set([
  ...TRANSPARENT,
  ...Object.keys(HEADINGS),
  'p',
  'ul',
  'ol',
  'pre',
  'blockquote',
  'hr',
  'table',
  'dl',
  'figcaption',
  'summary',
  'address',
])

const isElement = (node) => node.type === 'tag' || node.type === 'script' || node.type === 'style'
const isBlock = (node) => isElement(node) && BLOCKS.has(node.name)

/** Escapes characters Markdown would read as formatting. */
const escape = (text) =>
  text
    .replace(/[\\`*_[\]<]/g, '\\$&')
    .replace(/^(\s*)([#>+-])(?=\s|$)/gm, '$1\\$2')
    .replace(/^(\s*\d+)([.)])(?=\s)/gm, '$1\\$2')

/** Backticks around code, more than any run inside it. */
function codeSpan(code) {
  const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length))
  const fence = '`'.repeat(longest + 1)
  const pad = code.startsWith('`') || code.endsWith('`') ? ' ' : ''
  return `${fence}${pad}${code}${pad}${fence}`
}

/** A link or image address that cannot end the Markdown link early: ( ) and spaces percent-encoded. */
const address = (url) =>
  url.replace(
    /[()\s]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`,
  )

const rawText = (node) =>
  node.type === 'text' ? node.data : (node.children ?? []).map(rawText).join('')

function inline(nodes) {
  return nodes
    .map((node) => {
      if (node.type === 'text') return escape(node.data.replace(/\s+/g, ' '))
      if (!isElement(node) || SKIP.has(node.name)) return ''
      const inner = () => inline(node.children).trim()
      const wrap = (mark) => {
        const content = inner()
        return content ? `${mark}${content}${mark}` : ''
      }
      switch (node.name) {
        case 'br':
          return '\\\n'
        case 'strong':
        case 'b':
          return wrap('**')
        case 'em':
        case 'i':
          return wrap('*')
        case 'del':
        case 's':
        case 'strike':
          return wrap('~~')
        case 'code':
          return codeSpan(rawText(node))
        case 'a': {
          const href = node.attribs.href
          if (!href) return inner()
          const title = node.attribs.title ? ` "${node.attribs.title.replace(/"/g, '\\"')}"` : ''
          return `[${inner()}](${address(href)}${title})`
        }
        case 'img': {
          const title = node.attribs.title ? ` "${node.attribs.title.replace(/"/g, '\\"')}"` : ''
          return `![${escape(node.attribs.alt ?? '')}](${address(node.attribs.src ?? '')}${title})`
        }
        default:
          return inline(node.children)
      }
    })
    .join('')
}

const indent = (text, prefix) =>
  text
    .split('\n')
    .map((line, i) => (i === 0 || line === '' ? line : prefix + line))
    .join('\n')

function table(node) {
  const { cells } = tableGrid(node)
  if (cells.length === 0) return ''
  const cell = (text) => escape(text).replace(/\|/g, '\\|')
  const row = (values) => `| ${values.map(cell).join(' | ')} |`
  const [head, ...body] = cells
  return [row(head), `| ${head.map(() => '---').join(' | ')} |`, ...body.map(row)].join('\n')
}

function list(node, ordered) {
  let number = Number(node.attribs.start ?? 1)
  return node.children
    .filter((child) => isElement(child) && child.name === 'li')
    .map((item) => {
      const marker = ordered ? `${number++}. ` : '- '
      // A list right after the item's text stays tight: on the next line, no blank line.
      const parts = blocks(item.children, true)
      const content = parts
        .map((part, i) => (i === 0 ? '' : part.list ? '\n' : '\n\n') + part.text)
        .join('')
      return marker + indent(content, ' '.repeat(marker.length))
    })
    .join('\n')
}

function block(node) {
  const name = node.name
  if (name in HEADINGS) return `${'#'.repeat(HEADINGS[name])} ${inline(node.children).trim()}`
  if (name === 'p' || name === 'figcaption' || name === 'summary' || name === 'address') {
    return inline(node.children).trim()
  }
  if (name === 'ul' || name === 'ol') return list(node, name === 'ol')
  if (name === 'hr') return '---'
  if (name === 'table') return table(node)
  if (name === 'blockquote') {
    return blocks(node.children)
      .join('\n\n')
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n')
  }
  if (name === 'pre') {
    const code = node.children.find((child) => isElement(child) && child.name === 'code')
    const language = /language-(\S+)/.exec(code?.attribs.class ?? '')?.[1] ?? ''
    const content = rawText(node).replace(/\n$/, '')
    const longest = Math.max(2, ...(content.match(/`+/g) ?? []).map((run) => run.length))
    const fence = '`'.repeat(longest + 1)
    return `${fence}${language}\n${content}\n${fence}`
  }
  if (name === 'dl') {
    return node.children
      .filter(isElement)
      .map((child) =>
        child.name === 'dt'
          ? `**${inline(child.children).trim()}**`
          : inline(child.children).trim(),
      )
      .join('\n\n')
  }
  return blocks(node.children).join('\n\n')
}

/**
 * Block-level Markdown for a list of nodes; runs of inline content become
 * paragraphs. With `marked`, each block is { text, list } instead of text.
 */
function blocks(nodes, marked = false) {
  const result = []
  let run = []
  const add = (text, isList) => {
    if (text) result.push(marked ? { text, list: isList } : text)
  }
  const flush = () => {
    add(inline(run).trim(), false)
    run = []
  }
  for (const node of nodes) {
    if (isElement(node) && SKIP.has(node.name)) continue
    if (isBlock(node)) {
      flush()
      add(block(node), node.name === 'ul' || node.name === 'ol')
    } else run.push(node)
  }
  flush()
  return result
}

export function htmlToMarkdown(text) {
  return blocks(parseHtml(text).children)
    .join('\n\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
}
