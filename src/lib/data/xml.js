// XML 1.0: reading with well-formedness checks (errors name the line and
// column), conversion to and from JavaScript values, and re-indenting.
//
// Values follow a common convention: attributes become "@name" keys, text
// next to child elements becomes "#text", and repeated elements become arrays.
import { lineColumn } from './json.js'
import { ToolError } from '#toolkit/tool-error.js'

const NAME = /^[\p{L}_:][\u0300-\u036F\p{L}\p{N}_:.\-\u00B7\u203F-\u2040]*$/u
const PREDEFINED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

class XmlError {
  constructor(text) {
    this.text = text
  }
  fail(offset, message) {
    const { line, column } = lineColumn(this.text, offset)
    throw new ToolError(`Line ${line}, column ${column}: ${message}`)
  }
  where(offset) {
    const { line, column } = lineColumn(this.text, offset)
    return `line ${line}, column ${column}`
  }
}

/** Characters XML 1.0 allows (section 2.2): no control characters but tab and line breaks. */
const allowed = (code) =>
  code === 0x9 ||
  code === 0xa ||
  code === 0xd ||
  (code >= 0x20 && code <= 0xd7ff) ||
  (code >= 0xe000 && code <= 0xfffd) ||
  (code >= 0x10000 && code <= 0x10ffff)

function checkCharacters(text, errors) {
  for (let i = 0; i < text.length; i++) {
    const code = text.codePointAt(i)
    if (!allowed(code)) {
      const hex = code.toString(16).toUpperCase().padStart(4, '0')
      errors.fail(i, `the character U+${hex} is not allowed in XML.`)
    }
    if (code > 0xffff) i++
  }
}

/** Decodes the five predefined entities and character references. */
function decode(raw, offset, errors) {
  return raw.replace(/&([^;\s&<]*);?/g, (match, body, at) => {
    if (!match.endsWith(';')) errors.fail(offset + at, 'a bare & must be written &amp;.')
    const code = /^#x([0-9a-f]+)$/i.exec(body)
      ? parseInt(body.slice(2), 16)
      : /^#(\d+)$/.exec(body)
        ? Number(body.slice(1))
        : null
    if (code !== null) {
      if (!allowed(code)) errors.fail(offset + at, `${match} is not a character XML allows.`)
      return String.fromCodePoint(code)
    }
    if (body in PREDEFINED) return PREDEFINED[body]
    return errors.fail(
      offset + at,
      `${match} is not defined in XML, which only has &amp; &lt; &gt; &quot; &apos; and numbered references such as &#160;.`,
    )
  })
}

/**
 * Splits XML into tokens: { type, raw, start } with type one of text,
 * comment, cdata, pi, doctype, open (name, attributes, selfClosing) and close (name).
 */
export function tokenizeXml(text) {
  const errors = new XmlError(text)
  checkCharacters(text, errors)
  const tokens = []
  let pos = text.charCodeAt(0) === 0xfeff ? 1 : 0
  const until = (marker, from, what) => {
    const end = text.indexOf(marker, from)
    if (end === -1) errors.fail(from, `this ${what} is never closed with ${marker}.`)
    return end + marker.length
  }
  while (pos < text.length) {
    const start = pos
    if (text[pos] !== '<') {
      const end = text.indexOf('<', pos)
      pos = end === -1 ? text.length : end
      const raw = text.slice(start, pos)
      if (raw.includes(']]>')) {
        errors.fail(start + raw.indexOf(']]>'), ']]> may only end a CDATA section; write ]]&gt;.')
      }
      tokens.push({ type: 'text', raw, value: decode(raw, start, errors), start })
      continue
    }
    if (text.startsWith('<!--', pos)) {
      pos = until('-->', pos + 4, 'comment')
      tokens.push({ type: 'comment', raw: text.slice(start, pos), start })
    } else if (text.startsWith('<![CDATA[', pos)) {
      pos = until(']]>', pos + 9, 'CDATA section')
      const raw = text.slice(start, pos)
      tokens.push({ type: 'cdata', raw, value: raw.slice(9, -3), start })
    } else if (text.startsWith('<?', pos)) {
      pos = until('?>', pos + 2, 'processing instruction')
      tokens.push({ type: 'pi', raw: text.slice(start, pos), start })
    } else if (/^<!DOCTYPE/i.test(text.slice(pos, pos + 9))) {
      // The internal subset in [ ] may itself contain >.
      let depth = 0
      for (pos += 9; ; pos++) {
        if (pos >= text.length) errors.fail(start, 'this DOCTYPE is never closed with >.')
        if (text[pos] === '[') depth++
        else if (text[pos] === ']') depth--
        else if (text[pos] === '>' && depth <= 0) break
      }
      pos++
      tokens.push({ type: 'doctype', raw: text.slice(start, pos), start })
    } else if (text[pos + 1] === '/') {
      const match = /^<\/([^\s>]*)\s*>/.exec(text.slice(pos, pos + 1000))
      if (!match) errors.fail(start, 'an end tag must look like </name>.')
      pos += match[0].length
      tokens.push({ type: 'close', name: match[1], raw: match[0], start })
    } else {
      pos = openTag(text, pos, tokens, errors)
    }
  }
  return tokens
}

function openTag(text, start, tokens, errors) {
  const nameMatch = /^<([^\s/>]+)/.exec(text.slice(start, start + 1000))
  if (!nameMatch || !NAME.test(nameMatch[1])) {
    errors.fail(
      start,
      `“<${nameMatch?.[1] ?? ''}” does not start a valid tag; write a literal < as &lt;.`,
    )
  }
  const name = nameMatch[1]
  let pos = start + nameMatch[0].length
  const attributes = []
  const seen = new Set()
  for (;;) {
    const space = /^\s*/.exec(text.slice(pos, pos + 1000))[0].length
    pos += space
    if (text.startsWith('/>', pos) || text[pos] === '>') break
    if (pos >= text.length) errors.fail(start, `the tag <${name}> is never closed with >.`)
    if (space === 0) errors.fail(pos, `a space must separate the attributes of <${name}>.`)
    const attribute = /^([^\s=/>]+)\s*=\s*(["'])/.exec(text.slice(pos, pos + 1000))
    if (!attribute) {
      errors.fail(pos, `attributes of <${name}> must look like name="value".`)
    }
    const [whole, attrName, quote] = attribute
    if (!NAME.test(attrName)) errors.fail(pos, `“${attrName}” is not a valid attribute name.`)
    if (seen.has(attrName)) errors.fail(pos, `<${name}> has the attribute “${attrName}” twice.`)
    seen.add(attrName)
    const valueStart = pos + whole.length
    const valueEnd = text.indexOf(quote, valueStart)
    if (valueEnd === -1)
      errors.fail(pos, `the value of “${attrName}” is never closed with ${quote}.`)
    const raw = text.slice(valueStart, valueEnd)
    if (raw.includes('<'))
      errors.fail(valueStart + raw.indexOf('<'), 'attribute values cannot contain <; write &lt;.')
    attributes.push({ name: attrName, raw, quote, value: decode(raw, valueStart, errors) })
    pos = valueEnd + 1
  }
  const selfClosing = text[pos] === '/'
  pos += selfClosing ? 2 : 1
  tokens.push({ type: 'open', name, attributes, selfClosing, raw: text.slice(start, pos), start })
  return pos
}

/**
 * Parses XML into a tree: { type: 'document', children } with element nodes
 * { type: 'element', name, attributes, children, start } and the other tokens
 * as leaves. Checks that tags match and there is exactly one root element.
 */
export function parseXml(text) {
  if (text.trim() === '') throw new ToolError('There is no XML to read.')
  const errors = new XmlError(text)
  const document = { type: 'document', children: [] }
  const stack = [document]
  for (const token of tokenizeXml(text)) {
    const parent = stack.at(-1)
    if (token.type === 'open') {
      if (parent === document && document.children.some((child) => child.type === 'element')) {
        errors.fail(
          token.start,
          `there can be only one root element, but <${token.name}> comes after it.`,
        )
      }
      const element = {
        type: 'element',
        name: token.name,
        attributes: token.attributes,
        children: [],
        start: token.start,
      }
      parent.children.push(element)
      if (!token.selfClosing) stack.push(element)
    } else if (token.type === 'close') {
      if (parent === document) errors.fail(token.start, `</${token.name}> closes nothing.`)
      if (token.name !== parent.name) {
        errors.fail(
          token.start,
          `</${token.name}> does not match <${parent.name}> (opened at ${errors.where(parent.start)}).`,
        )
      }
      stack.pop()
    } else if (token.type === 'text' && parent === document) {
      if (token.raw.trim() !== '')
        errors.fail(token.start + token.raw.search(/\S/), 'there is text outside the root element.')
    } else {
      parent.children.push(token)
    }
  }
  if (stack.length > 1) {
    const open = stack.at(-1)
    errors.fail(open.start, `<${open.name}> is never closed.`)
  }
  if (!document.children.some((child) => child.type === 'element')) {
    throw new ToolError('There is no root element.')
  }
  return document
}

/** The element's value: text alone, or an object of "@attributes", children and "#text". */
function elementValue(element, convert) {
  const elements = element.children.filter((child) => child.type === 'element')
  const texts = element.children
    .filter((child) => child.type === 'text' || child.type === 'cdata')
    .map((child) => child.value)
  const text = texts.join('')
  if (element.attributes.length === 0 && elements.length === 0) return convert(text)
  const value = {}
  for (const attribute of element.attributes) value[`@${attribute.name}`] = convert(attribute.value)
  for (const child of elements) {
    const childValue = elementValue(child, convert)
    // An element's own value is never an array, so an array means "repeated".
    if (!Object.hasOwn(value, child.name)) value[child.name] = childValue
    else if (Array.isArray(value[child.name])) value[child.name].push(childValue)
    else value[child.name] = [value[child.name], childValue]
  }
  // Text between child elements: each piece trimmed, joined by single spaces.
  const mixed =
    elements.length > 0
      ? texts
          .map((piece) => piece.trim())
          .filter(Boolean)
          .join(' ')
      : text
  if (mixed.trim() !== '') value['#text'] = convert(mixed)
  return value
}

/** XML as a JavaScript value: { rootName: … }. `convert` turns text into values. */
export function xmlToValue(text, convert = (value) => value) {
  const root = parseXml(text).children.find((child) => child.type === 'element')
  return { [root.name]: elementValue(root, convert) }
}

const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeAttribute = (text) => escapeText(text).replace(/"/g, '&quot;')

function checkName(name) {
  if (!NAME.test(name)) {
    throw new ToolError(
      `“${name}” cannot be an XML name. Names start with a letter or _, and have no spaces.`,
    )
  }
}

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const scalar = (value) => (value === null ? '' : String(value))

function writeElement(name, value, depth, lines) {
  const indent = '  '.repeat(depth)
  if (Array.isArray(value)) {
    for (const item of value) {
      if (Array.isArray(item)) writeElement(name, { item }, depth, lines)
      else writeElement(name, item, depth, lines)
    }
    return
  }
  checkName(name)
  if (!isPlainObject(value)) {
    lines.push(
      value === null || value === ''
        ? `${indent}<${name}/>`
        : `${indent}<${name}>${escapeText(scalar(value))}</${name}>`,
    )
    return
  }
  const attributes = []
  const children = []
  let text = null
  for (const [key, child] of Object.entries(value)) {
    if (key === '#text') text = scalar(child)
    else if (key.startsWith('@')) {
      if (typeof child === 'object' && child !== null)
        throw new ToolError(`The attribute “${key}” must be text, a number or true/false.`)
      checkName(key.slice(1))
      attributes.push(` ${key.slice(1)}="${escapeAttribute(scalar(child))}"`)
    } else children.push([key, child])
  }
  const open = `${indent}<${name}${attributes.join('')}`
  if (children.length === 0) {
    lines.push(text === null || text === '' ? `${open}/>` : `${open}>${escapeText(text)}</${name}>`)
    return
  }
  lines.push(`${open}>`)
  if (text !== null && text !== '') lines.push(`${indent}  ${escapeText(text)}`)
  for (const [key, child] of children) writeElement(key, child, depth + 1, lines)
  lines.push(`${indent}</${name}>`)
}

/**
 * A JavaScript value as XML. An object with one key (not an attribute) names
 * the root element; anything else goes inside <root>.
 */
export function valueToXml(value) {
  const keys = isPlainObject(value) ? Object.keys(value) : []
  const single =
    keys.length === 1 &&
    !keys[0].startsWith('@') &&
    keys[0] !== '#text' &&
    !Array.isArray(value[keys[0]])
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>']
  if (single) writeElement(keys[0], value[keys[0]], 0, lines)
  else writeElement('root', Array.isArray(value) ? { item: value } : value, 0, lines)
  return lines.join('\n')
}

/**
 * Re-indents XML, keeping attribute values, text, comments and CDATA as they
 * are. Elements that hold only text stay on one line.
 */
export function formatXml(text, unit = '  ') {
  const document = parseXml(text)
  const lines = []
  const tag = (element) =>
    `<${element.name}${element.attributes.map((a) => ` ${a.name}=${a.quote}${a.raw}${a.quote}`).join('')}`
  const write = (node, depth) => {
    const indent = unit.repeat(depth)
    if (node.type !== 'element') {
      // Whitespace-only text was left out above, so every leaf has something to show.
      lines.push(indent + (node.type === 'text' ? node.raw.trim() : node.raw))
      return
    }
    const children = node.children.filter(
      (child) => child.type !== 'text' || child.raw.trim() !== '',
    )
    if (children.length === 0) lines.push(`${indent}${tag(node)}/>`)
    else if (children.every((child) => child.type === 'text' || child.type === 'cdata')) {
      lines.push(`${indent}${tag(node)}>${node.children.map((c) => c.raw).join('')}</${node.name}>`)
    } else {
      lines.push(`${indent}${tag(node)}>`)
      for (const child of children) write(child, depth + 1)
      lines.push(`${indent}</${node.name}>`)
    }
  }
  for (const child of document.children) write(child, 0)
  return lines.join('\n')
}
