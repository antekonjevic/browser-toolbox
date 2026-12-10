// An SVG image as JSX, on its own or as a React component.
import { htmlToJsx } from '#lib/markup/html-jsx.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'SVG'
export const outputLabel = 'JSX'

export const options = [
  { id: 'component', type: 'switch', label: 'Wrap in a component', default: true },
  { id: 'name', type: 'text', label: 'Component name', default: 'Icon' },
  { id: 'props', type: 'switch', label: 'Pass props on to the SVG', default: true },
  { id: 'comments', type: 'switch', label: 'Keep comments', default: false },
]

// What an SVG file may start with that has no place in JSX.
const PROLOG = /^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!DOCTYPE[^>[]*(?:\[[^\]]*\])?[^>]*>\s*)?/i
const COMMENT = /<!--[\s\S]*?-->/g

/** Where the opening tag that starts at `from` ends: the place of its ">" or "/>". */
function tagEnd(jsx, from) {
  let quote = null
  let depth = 0
  for (let at = from; ; at += 1) {
    const char = jsx[at]
    if (quote) {
      if (char === '\\') at += 1
      else if (char === quote) quote = null
    } else if (char === '"' || (depth > 0 && char === "'")) quote = char
    else if (char === '{') depth += 1
    else if (char === '}') depth -= 1
    else if (depth === 0 && char === '>') return jsx[at - 1] === '/' ? at - 2 : at
  }
}

export function run(input, { component, name, props, comments }) {
  let svg = input.replace(PROLOG, '')
  if (!comments) svg = svg.replace(COMMENT, '')
  svg = svg.trim()
  if (!/^<svg[\s>/]/i.test(svg.replace(COMMENT, '').trim())) {
    throw new ToolError('This is not an SVG image: it must start with an <svg> tag.')
  }
  if (!component) return htmlToJsx(svg)
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name.trim())) {
    throw new ToolError(
      'The component name must start with a capital letter and have only letters and digits, such as ArrowIcon.',
    )
  }
  const jsx = htmlToJsx(svg, { component: true })
  if (!props) return jsx.replace('function Component()', `function ${name.trim()}()`)
  const end = tagEnd(jsx, jsx.indexOf('<svg'))
  return `${jsx.slice(0, end)} {...props}${jsx.slice(end)}`.replace(
    'function Component()',
    `function ${name.trim()}(props)`,
  )
}

export const examples = [
  {
    input:
      '<?xml version="1.0" encoding="UTF-8"?>\n<!-- arrow -->\n<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">\n  <path d="M5 12h14"/>\n  <path d="m13 6 6 6-6 6" class="head"/>\n</svg>',
    output:
      'export default function Icon(props) {\n  return (\n    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...props}>\n      <path d="M5 12h14" />\n      <path d="m13 6 6 6-6 6" className="head" />\n    </svg>\n  )\n}',
  },
  {
    input: '<!-- close -->\n<svg viewBox="0 0 10 10" style="color: red"><text>a > b</text></svg>',
    options: { component: false, comments: true },
    output:
      '<>\n  {/* close */}\n  <svg viewBox="0 0 10 10" style={{ color: \'red\' }}>\n    <text>a &gt; b</text>\n  </svg>\n</>',
  },
  {
    input: '<svg viewBox="0 0 1 1"/>',
    options: { name: 'Dot', props: false },
    output: 'export default function Dot() {\n  return (\n    <svg viewBox="0 0 1 1" />\n  )\n}',
  },
]

export const invalid = ['<div>not an image</div>', 'M5 12h14', '<!-- only a comment -->']
