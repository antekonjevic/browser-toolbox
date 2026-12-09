import { parseHtml } from '#lib/markup/html.js'

export const inputLabel = 'HTML'
export const outputLabel = 'Text'

export const options = [
  {
    id: 'lines',
    type: 'switch',
    label: 'Start a new line where a paragraph, heading or list item ends',
    default: true,
  },
  { id: 'tidy', type: 'switch', label: 'Tidy up spaces and blank lines', default: true },
]

// Their content is not text of the page.
const SKIPPED = new Set(['head', 'template'])
const BLOCKS = new Set(
  `address article aside blockquote dd details dialog div dl dt fieldset figcaption figure
  footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tr ul`.split(
    /\s+/,
  ),
)

export function run(input, { lines, tidy }) {
  const document = parseHtml(input)
  let out = ''
  const breakLine = () => {
    if (out !== '' && !out.endsWith('\n')) out += '\n'
  }
  const walk = (node) => {
    if (node.type === 'text') out += node.data
    // Everything that is not an element is left out: comments, scripts and styles.
    if (node.type !== 'tag' || SKIPPED.has(node.name)) return
    if (node.name === 'br' && lines) out += '\n'
    const block = lines && BLOCKS.has(node.name)
    if (block) breakLine()
    node.children.forEach(walk)
    if (block) breakLine()
  }
  document.children.forEach(walk)
  if (!tidy) return out
  return out
    .replace(/[ \t\f\v\u{a0}]+/gu, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export const examples = [
  {
    input:
      '<h1>Release notes</h1>\n<p>Version <b>2.0</b> is out &amp; ready.<br>Read <a href="https://example.com/blog">the post</a>.</p>\n<ul><li>Faster</li><li>Smaller</li></ul>\n<script>track()</script><style>p { color: red }</style><!-- draft -->',
    output: 'Release notes\n\nVersion 2.0 is out & ready.\nRead the post.\n\nFaster\nSmaller',
  },
  {
    input: '<p>One</p><p>Two <i>and</i>   three</p>',
    options: { lines: false, tidy: false },
    output: 'OneTwo and   three',
  },
  {
    input:
      '<html><head><title>Tab title</title></head><body><div>Hello,<br>world</div></body></html>',
    options: { lines: false },
    output: 'Hello,world',
  },
]
