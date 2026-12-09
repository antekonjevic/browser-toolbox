// HTML as JSX: React's attribute names, style objects, self-closed empty
// elements, and text escaped so that it shows the same.
import { parseDocument } from 'htmlparser2'
import { cssTree } from './css.js'
import { BOOLEAN_ATTRIBUTES, INLINE, VOID } from './html.js'
import { jsKey, jsValue, styleKey, styleValue } from './style-object.js'
import { ToolError } from '#toolkit/tool-error.js'

const byLowerCase = (names) => new Map(names.map((name) => [name.toLowerCase(), name]))

// The parser lowers tag names; SVG's camelCase names are put back.
const SVG_TAGS = byLowerCase(
  (
    'animateMotion animateTransform clipPath feBlend feColorMatrix feComponentTransfer feComposite ' +
    'feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA ' +
    'feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset ' +
    'fePointLight feSpecularLighting feSpotLight feTile feTurbulence foreignObject linearGradient ' +
    'radialGradient textPath'
  ).split(' '),
)

// React's names for attributes that are more than one word. Names with a
// hyphen or colon (stroke-width, xlink:href) are turned into camelCase by rule.
const ATTRIBUTES = byLowerCase(
  (
    'accessKey allowFullScreen autoCapitalize autoComplete autoCorrect autoFocus autoPlay cellPadding ' +
    'cellSpacing charSet colSpan contentEditable controlsList crossOrigin dateTime encType ' +
    'enterKeyHint fetchPriority formAction formEncType formMethod formNoValidate formTarget ' +
    'frameBorder hrefLang inputMode itemID itemProp itemRef itemScope itemType marginHeight ' +
    'marginWidth maxLength minLength noModule noValidate playsInline popoverTarget ' +
    'popoverTargetAction readOnly referrerPolicy rowSpan spellCheck srcDoc srcLang srcSet tabIndex ' +
    'useMap ' +
    'attributeName attributeType baseFrequency baseProfile calcMode clipPathUnits diffuseConstant ' +
    'edgeMode filterUnits gradientTransform gradientUnits kernelMatrix kernelUnitLength keyPoints ' +
    'keySplines keyTimes lengthAdjust limitingConeAngle markerHeight markerUnits markerWidth ' +
    'maskContentUnits maskUnits numOctaves pathLength patternContentUnits patternTransform ' +
    'patternUnits pointsAtX pointsAtY pointsAtZ preserveAlpha preserveAspectRatio primitiveUnits ' +
    'refX refY repeatCount repeatDur requiredExtensions requiredFeatures specularConstant ' +
    'specularExponent spreadMethod startOffset stdDeviation stitchTiles surfaceScale systemLanguage ' +
    'tableValues targetX targetY textLength viewBox xChannelSelector yChannelSelector zoomAndPan'
  ).split(' '),
)

const EVENTS = byLowerCase(
  (
    'onAbort onAnimationEnd onAnimationIteration onAnimationStart onAuxClick onBeforeInput onBlur ' +
    'onCanPlay onCanPlayThrough onChange onClick onCompositionEnd onCompositionStart ' +
    'onCompositionUpdate onContextMenu onCopy onCut onDrag onDragEnd onDragEnter onDragLeave ' +
    'onDragOver onDragStart onDrop onDurationChange onEmptied onEnded onError onFocus onInput ' +
    'onInvalid onKeyDown onKeyPress onKeyUp onLoad onLoadedData onLoadedMetadata onLoadStart ' +
    'onMouseDown onMouseEnter onMouseLeave onMouseMove onMouseOut onMouseOver onMouseUp onPaste ' +
    'onPause onPlay onPlaying onPointerCancel onPointerDown onPointerEnter onPointerLeave ' +
    'onPointerMove onPointerOut onPointerOver onPointerUp onProgress onRateChange onReset onResize ' +
    'onScroll onSeeked onSeeking onSelect onStalled onSubmit onSuspend onTimeUpdate onToggle ' +
    'onTouchCancel onTouchEnd onTouchMove onTouchStart onTransitionEnd onVolumeChange onWaiting ' +
    'onWheel'
  ).split(' '),
).set('ondblclick', 'onDoubleClick')

// Attributes React takes as numbers.
const NUMERIC = new Set([
  'tabIndex',
  'colSpan',
  'rowSpan',
  'maxLength',
  'minLength',
  'rows',
  'cols',
  'size',
  'span',
  'start',
])

// Elements that start on a new line in a browser, or show nothing: a space
// next to one of these is never seen.
const BLOCKS = new Set(
  (
    'address article aside blockquote body caption col colgroup dd details dialog div dl dt ' +
    'fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html li link ' +
    'main meta nav noscript ol optgroup option p pre script section source style summary table ' +
    'tbody td template tfoot th thead title tr track ul'
  ).split(' '),
)

// Whose text keeps its line breaks and spaces.
const PRESERVED = new Set(['pre', 'textarea', 'script', 'style'])

const isElement = (node) => node.type === 'tag' || node.type === 'script' || node.type === 'style'
const isText = (node) => node.type === 'text'
// HTML's own white space. JavaScript's \s would also take the no-break space.
const SPACE = '[ \\t\\n\\r\\f]'
const collapse = (text) => text.replace(new RegExp(`${SPACE}+`, 'g'), ' ')
const trim = (text) => text.replace(new RegExp(`^${SPACE}+|${SPACE}+$`, 'g'), '')
const trimStart = (text) => text.replace(new RegExp(`^${SPACE}+`), '')
const trimEnd = (text) => text.replace(new RegExp(`${SPACE}+$`), '')
const isSpace = (text) => trim(text) === ''

const TEXT_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '{': '&#123;',
  '}': '&#125;',
  '\u00A0': '&nbsp;',
}
const escapeText = (text) => text.replace(/[&<>{}\u00A0]/g, (char) => TEXT_ESCAPES[char])

/** Text as a template literal in braces, for content whose line breaks matter. */
const literal = (text) =>
  `{\`${text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\`}`

const comment = (node) => `{/*${node.data.replace(/\*\//g, '* /')}*/}`

function attributeName(name) {
  const lower = name.toLowerCase()
  if (lower === 'class') return 'className'
  if (lower === 'for') return 'htmlFor'
  if (lower.startsWith('data-') || lower.startsWith('aria-')) return lower
  if (/[-:]/.test(lower)) return lower.replace(/[-:]([a-z0-9])/g, (_, char) => char.toUpperCase())
  // An attribute written in capitals is still the HTML one.
  return ATTRIBUTES.get(lower) ?? EVENTS.get(lower) ?? (/[a-z]/.test(name) ? name : lower)
}

function styleObject(value) {
  let items
  try {
    items = cssTree(value)
  } catch (error) {
    throw new ToolError(`The attribute style="${value}" could not be read. ${error.message}`)
  }
  const pairs = items
    .filter((item) => item.type === 'declaration')
    .map(
      (item) =>
        `${jsKey(styleKey(item.property))}: ${jsValue(styleValue(item.property, item.value))}`,
    )
  return `{{ ${pairs.join(', ')} }}`
}

/** A string attribute value: quoted when JSX reads it the same, else as an expression. */
function attributeValue(value) {
  // JSX reads entities inside quoted values, so an & is written as an expression.
  if (/[&\n\r]/.test(value) || (value.includes('"') && value.includes("'"))) {
    return `{${JSON.stringify(value)}}`
  }
  return value.includes('"') ? `'${value}'` : `"${value}"`
}

function attributes(node) {
  const out = []
  for (const [written, value] of Object.entries(node.attribs)) {
    let name = attributeName(written)
    if (node.name === 'input' && name === 'value') name = 'defaultValue'
    if (node.name === 'input' && name === 'checked') name = 'defaultChecked'
    if (name === 'style') {
      if (!isSpace(value)) out.push(`style=${styleObject(value)}`)
    } else if (EVENTS.has(written.toLowerCase())) {
      out.push(`${name}={(event) => { ${value.trim()} }}`)
    } else if (value === '' && BOOLEAN_ATTRIBUTES.has(written.toLowerCase())) out.push(name)
    else if (NUMERIC.has(name) && /^-?\d+$/.test(value)) out.push(`${name}={${Number(value)}}`)
    else out.push(`${name}=${attributeValue(value)}`)
  }
  return out.map((attribute) => ` ${attribute}`).join('')
}

/** The text inside textarea, script and style, exactly as written. */
function preservedText(node) {
  const text = node.children.map((child) => child.data).join('')
  // A browser drops a line break right after <textarea>.
  return node.name === 'textarea' ? text.replace(/^\r?\n/, '') : text
}

/** A node on one line. */
function inline(node, preserved = false) {
  if (isText(node)) return preserved ? literal(node.data) : escapeText(collapse(node.data))
  if (node.type === 'comment') return comment(node)
  if (!isElement(node)) return ''
  if (node.name === 'textarea') {
    const text = preservedText(node)
    const value = /[\n\r`]/.test(text) || !/^[^"&]*$/.test(text) ? literal(text) : `"${text}"`
    return `<textarea${attributes(node)}${text === '' ? '' : ` defaultValue=${value}`} />`
  }
  const open = `<${node.name}${attributes(node)}`
  let content
  if (node.name === 'script' || node.name === 'style') {
    const text = preservedText(node)
    content = isSpace(text) ? '' : literal(text)
  } else if (node.name === 'pre' || preserved) {
    const children = node.children.map((child) => inline(child, true))
    if (node.name === 'pre' && isText(node.children[0] ?? {})) {
      children[0] = literal(node.children[0].data.replace(/^\r?\n/, ''))
    }
    content = children.join('')
  } else content = node.children.map((child) => inline(child)).join('')
  return VOID.has(node.name) || content === '' ? `${open} />` : `${open}>${content}</${node.name}>`
}

const isInline = (node) =>
  isText(node) || (isElement(node) && INLINE.has(node.name) && node.children.every(isInline))

/** Whether a space between two neighbours would be seen in a browser. */
const spaceShows = (node, inSvg) => !inSvg && isElement(node) && !BLOCKS.has(node.name)

export function htmlToJsx(text, { component = false } = {}) {
  if (text.trim() === '') throw new ToolError('There is no HTML to read.')
  const document = parseDocument(text, { lowerCaseAttributeNames: false })
  const rename = (node) => {
    if (isElement(node)) node.name = SVG_TAGS.get(node.name) ?? node.name
    node.children?.forEach(rename)
  }
  rename(document)

  const lines = []
  const write = (node, depth, inSvg) => {
    const indent = '  '.repeat(depth)
    if (!isElement(node) || PRESERVED.has(node.name) || VOID.has(node.name)) {
      lines.push(indent + trim(inline(node)))
      return
    }
    const children = node.children.filter((child) => !isText(child) || !isSpace(child.data))
    if (children.every(isInline)) {
      const line = indent + inline({ ...node, children: trimEdges(node.children) })
      if (line.length <= WIDTH || segments(node.children).length < 2) {
        lines.push(line)
        return
      }
    }
    lines.push(`${indent}<${node.name}${attributes(node)}>`)
    writeChildren(node.children, depth + 1, inSvg || node.name === 'svg')
    lines.push(`${indent}</${node.name}>`)
  }

  // Runs of text and inline elements share a line; other children get their
  // own lines. JSX drops the line breaks between them, so where a space
  // would have shown in the browser it is written out as {' '}.
  const writeChildren = (nodes, depth, inSvg) => {
    const indent = '  '.repeat(depth)
    const units = []
    for (const node of nodes) {
      if (node.type === 'directive') continue
      if (isInline(node) && units.at(-1)?.run) units.at(-1).run.push(node)
      else units.push(isInline(node) ? { run: [node] } : { node })
    }
    units.forEach((unit, i) => {
      const before = lines.length
      if (unit.node) write(unit.node, depth, inSvg)
      else {
        const content = trim(unit.run.map((node) => inline(node)).join(''))
        const parts = segments(unit.run)
        if (indent.length + content.length > WIDTH && parts.length > 1) {
          // A long row of elements: one per line, the spaces between written out.
          parts.forEach((part, n) =>
            lines.push(indent + part + (n < parts.length - 1 ? "{' '}" : '')),
          )
        } else if (content) lines.push(indent + content)
      }
      const next = units[i + 1]
      if (!next || lines.length === before) return
      // The neighbour the space would sit next to, past a run of only spaces.
      const after = isBlank(next) ? units[i + 2] : next
      if (!after) return
      const spaced = unit.run
        ? trimEnd(unit.run.at(-1).data ?? '') !== (unit.run.at(-1).data ?? '')
        : trimStart(next.run?.[0].data ?? '') !== (next.run?.[0].data ?? '')
      const shows = [unit, after].every((u) => u.run || spaceShows(u.node, inSvg))
      if (spaced && shows) lines[lines.length - 1] += "{' '}"
    })
  }

  const depth = component ? 2 : 0
  const roots = document.children.filter(
    (node) => node.type !== 'directive' && (!isText(node) || !isSpace(node.data)),
  )
  if (roots.length === 0) throw new ToolError('There are no elements or text in this HTML.')
  if (roots.length === 1 && isElement(roots[0])) write(roots[0], depth, false)
  else {
    lines.push(`${'  '.repeat(depth)}<>`)
    writeChildren(document.children, depth + 1, false)
    lines.push(`${'  '.repeat(depth)}</>`)
  }
  const jsx = lines.join('\n')
  return component ? `export default function Component() {\n  return (\n${jsx}\n  )\n}` : jsx
}

// Lines longer than this are broken where that is safe.
const WIDTH = 80

/**
 * A run of inline nodes cut at the spaces between two elements, the places
 * where a line can break without splitting a sentence.
 */
function segments(run) {
  const parts = [[]]
  run.forEach((node, i) => {
    const between =
      isText(node) &&
      isSpace(node.data) &&
      isElement(run[i - 1] ?? {}) &&
      isElement(run[i + 1] ?? {})
    if (between) parts.push([])
    else parts.at(-1).push(node)
  })
  return parts.map((part) => trim(part.map((node) => inline(node)).join(''))).filter(Boolean)
}

/** A run that holds only spaces and line breaks. */
const isBlank = (unit) =>
  Boolean(unit.run) && unit.run.every((node) => isText(node) && isSpace(node.data))

/** Children without the spaces at the two ends of their line. */
function trimEdges(children) {
  const out = children.map((child) => ({ ...child }))
  const first = out[0]
  const last = out.at(-1)
  if (first && isText(first)) first.data = trimStart(first.data)
  if (last && isText(last)) last.data = trimEnd(last.data)
  return out.filter((child) => !isText(child) || child.data !== '')
}
