import { htmlToMarkdown } from '#lib/markup/html-markdown.js'

export const inputLabel = 'HTML'
export const outputLabel = 'Markdown'

export const run = (input) => htmlToMarkdown(input)

export const examples = [
  {
    input:
      '<h2>Install</h2><p>Run <code>npm install</code>, then read <a href="https://example.com">the guide</a>.</p><ul><li><strong>Fast</strong></li><li>Small</li></ul>',
    output:
      '## Install\n\nRun `npm install`, then read [the guide](https://example.com).\n\n- **Fast**\n- Small',
  },
  {
    input:
      '<pre><code class="language-js">console.log(1)\n</code></pre><blockquote><p>Note</p></blockquote>',
    output: '```js\nconsole.log(1)\n```\n\n> Note',
  },
]
