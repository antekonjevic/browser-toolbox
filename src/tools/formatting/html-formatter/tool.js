import { formatHtml } from '#lib/markup/html.js'
import { INDENT_FIELD } from '#lib/data/json.js'

export const inputLabel = 'HTML'

export const options = [INDENT_FIELD]

const UNITS = { 2: '  ', 4: '    ', tab: '\t' }

export const run = (input, { indent }) => formatHtml(input, UNITS[indent])

export const examples = [
  {
    input:
      '<div class="card"><h2>Hello</h2><p>Some <b>bold</b> text.</p><ul><li>One</li><li>Two</li></ul></div>',
    output:
      '<div class="card">\n  <h2>Hello</h2>\n  <p>Some <b>bold</b> text.</p>\n  <ul>\n    <li>One</li>\n    <li>Two</li>\n  </ul>\n</div>',
  },
  {
    input: '<section><img src="a.png" alt=""><pre>  keep\n  this</pre></section>',
    options: { indent: '4' },
    output: '<section>\n    <img src="a.png" alt="">\n    <pre>  keep\n  this</pre>\n</section>',
  },
]
