import { marked } from 'marked'
import { describe, expect, it } from 'vitest'
import { htmlToMarkdown } from './html-markdown.js'

const HTML =
  '<h1>Title</h1><p>Hello <strong>bold</strong> and <em>it</em>, <code>a`b</code>, <a href="https://x.org/a b" title="T">link</a>, <del>gone</del>.<br>Line two with * star and _under_ and [brackets].</p>' +
  '<p># not heading</p><ul><li>One</li><li>Two<ul><li>Nested</li></ul></li></ul><ol start="3"><li>Three</li><li>Four</li></ol>' +
  '<blockquote><p>Quote</p><p>More</p></blockquote><pre><code class="language-js">const a = 1\n```\n</code></pre>' +
  '<table><tr><th>A</th><th>B|c</th></tr><tr><td>1</td><td>2</td></tr></table><hr><p><img src="x.png" alt="Logo" title="Big"> 1. not a list</p>' +
  '<div>loose <span>text</span><p>then para</p></div><dl><dt>Term</dt><dd>Meaning</dd></dl><script>x</script>'

const MARKDOWN = `# Title

Hello **bold** and *it*, \`\`a\`b\`\`, [link](https://x.org/a%20b "T"), ~~gone~~.\\
Line two with \\* star and \\_under\\_ and \\[brackets\\].

\\# not heading

- One
- Two
  - Nested

3. Three
4. Four

> Quote
>
> More

\`\`\`\`js
const a = 1
\`\`\`
\`\`\`\`

| A | B\\|c |
| --- | --- |
| 1 | 2 |

---

![Logo](x.png "Big") 1\\. not a list

loose text

then para

**Term**

Meaning`

describe('htmlToMarkdown', () => {
  it('converts every common element', () => {
    expect(htmlToMarkdown(HTML)).toBe(MARKDOWN)
  })

  // marked turning the Markdown back into HTML must give the same structure.
  it('gives Markdown that marked reads back the same way', () => {
    const back = marked.parse(MARKDOWN, { async: false })
    for (const piece of [
      '<h1>Title</h1>',
      '<strong>bold</strong>',
      '<em>it</em>',
      '<code>a`b</code>',
      '<a href="https://x.org/a%20b" title="T">link</a>',
      '<del>gone</del>',
      'Line two with * star and _under_ and [brackets].',
      '<p># not heading</p>',
      '<li>Two<ul>\n<li>Nested</li>\n</ul>\n</li>',
      '<ol start="3">',
      '<blockquote>\n<p>Quote</p>\n<p>More</p>\n</blockquote>',
      '<pre><code class="language-js">const a = 1\n```\n</code></pre>',
      '<th>B|c</th>',
      '<hr>',
      '<img src="x.png" alt="Logo" title="Big"> 1. not a list',
    ]) {
      expect(back).toContain(piece)
    }
  })

  it('handles empty marks, links without href, and code with edge backticks', () => {
    expect(htmlToMarkdown('<p><b> </b><a>plain</a> <code>`x`</code> <i>i</i></p>')).toBe(
      'plain `` `x` `` *i*',
    )
    expect(htmlToMarkdown('<pre>no code element</pre>')).toBe('```\nno code element\n```')
    expect(htmlToMarkdown('<table></table><p>after</p>')).toBe('after')
    expect(htmlToMarkdown('<ul><li><p>A</p><p>B</p></li></ul>')).toBe('- A\n\n  B')
    expect(htmlToMarkdown('<p><code>plain<!--c--></code> a<!--c--><script>x</script>b</p>')).toBe(
      '`plain` ab',
    )
    expect(htmlToMarkdown('<p><a href="/x(1)">x</a> <img src="a b.png"> <img></p>')).toBe(
      '[x](/x%281%29) ![](a%20b.png) ![]()',
    )
  })
})
