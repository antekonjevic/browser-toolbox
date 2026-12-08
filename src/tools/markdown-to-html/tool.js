import { marked } from 'marked'

export const inputLabel = 'Markdown'
export const outputLabel = 'HTML'

export const run = (input) => marked.parse(input, { async: false, gfm: true }).trimEnd()

export const examples = [
  {
    input: '# Hello\n\nSome **bold** text and a [link](https://example.com).\n\n- one\n- two',
    output:
      '<h1>Hello</h1>\n<p>Some <strong>bold</strong> text and a <a href="https://example.com">link</a>.</p>\n<ul>\n<li>one</li>\n<li>two</li>\n</ul>',
  },
  {
    input: '| a | b |\n|---|---|\n| 1 | ~~2~~ |',
    output:
      '<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>\n</tr>\n</thead>\n<tbody><tr>\n<td>1</td>\n<td><del>2</del></td>\n</tr>\n</tbody></table>',
  },
]
