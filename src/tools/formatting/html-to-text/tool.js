import { htmlToText } from '#lib/markup/html.js'

export const inputLabel = 'HTML'
export const outputLabel = 'Text'

export const run = (input) => htmlToText(input)

export const examples = [
  {
    input:
      '<h1>Release notes</h1><p>Version <b>2.0</b> is out. Read <a href="https://example.com/blog">the post</a>.</p><ul><li>Faster</li><li>Smaller</li></ul>',
    output:
      'Release notes\n\nVersion 2.0 is out. Read the post (https://example.com/blog).\n\n- Faster\n- Smaller',
  },
  {
    input: '<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ada</td><td>36</td></tr></table>',
    output: 'Name\tAge\nAda\t36',
  },
]
