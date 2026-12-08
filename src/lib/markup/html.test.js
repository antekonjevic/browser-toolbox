import { describe, expect, it } from 'vitest'
import { formatHtml, htmlToText, parseHtml, pickTable, tableGrid, textContent } from './html.js'
import { ToolError } from '#toolkit/tool-error.js'

const PAGE = `<!doctype html><html><head><title>T</title><style>p{}</style></head><body>
<h1>Title  here</h1><p>Hello <b>world</b>, see <a href="https://x.org">the docs</a> and <a href="#top">top</a>
and <a href="https://y.org">https://y.org</a>.<br>Next line &amp; more</p>
<ul><li>One</li><li>Two<ol start="3"><li>Three</li><li>Four</li></ol></li></ul>
<pre>  code
    indented</pre>
<table><tr><th>a</th><th>b</th></tr><tr><td>1</td><td>2</td></tr></table><hr>
<p>End <img alt="logo" src="x.png"> <img src="y.png"></p><script>alert(1)</script></body></html>`

describe('htmlToText', () => {
  it('keeps the structure readable', () => {
    expect(htmlToText(PAGE)).toBe(`Title here

Hello world, see the docs (https://x.org) and top and https://y.org.
Next line & more

- One
- Two
  3. Three
  4. Four

  code
    indented

a\tb
1\t2

———

End logo`)
  })

  it('handles plain text and empty elements', () => {
    expect(htmlToText('just   text')).toBe('just text')
    expect(htmlToText('<p></p><p>a</p><!-- c -->')).toBe('a')
    expect(htmlToText('<div>a</div><div>b</div>')).toBe('a\nb')
  })
})

describe('formatHtml', () => {
  it('indents blocks, keeps inline runs and verbatim content', () => {
    expect(formatHtml(PAGE)).toBe(`<!doctype html>
<html>
  <head>
    <title>T</title>
    <style>p{}</style>
  </head>
  <body>
    <h1>Title here</h1>
    <p>Hello <b>world</b>, see <a href="https://x.org">the docs</a> and <a href="#top">top</a> and <a href="https://y.org">https://y.org</a>.<br>Next line &amp; more</p>
    <ul>
      <li>One</li>
      <li>
        Two
        <ol start="3">
          <li>Three</li>
          <li>Four</li>
        </ol>
      </li>
    </ul>
    <pre>  code
    indented</pre>
    <table>
      <tr>
        <th>a</th>
        <th>b</th>
      </tr>
      <tr>
        <td>1</td>
        <td>2</td>
      </tr>
    </table>
    <hr>
    <p>End <img alt="logo" src="x.png"> <img src="y.png"></p>
    <script>alert(1)</script>
  </body>
</html>`)
  })

  it('writes boolean attributes bare and picks quotes', () => {
    expect(formatHtml(`<input disabled value="" title='say "hi"'>`)).toBe(
      `<input disabled value="" title='say "hi"'>`,
    )
  })

  it('keeps comments and text between blocks, with any indent', () => {
    expect(formatHtml('<div>lead <!-- note --><p>x</p>tail <i>end</i></div>', '\t')).toBe(
      '<div>\n\tlead\n\t<!-- note -->\n\t<p>x</p>\n\ttail <i>end</i>\n</div>',
    )
    expect(formatHtml('<div><div></div></div>')).toBe('<div>\n  <div></div>\n</div>')
    expect(formatHtml('<textarea>  a\n b </textarea>')).toBe('<textarea>  a\n b </textarea>')
    expect(formatHtml('text  first\n<div>x</div>\n')).toBe('text first\n<div>x</div>')
    expect(formatHtml('<pre>a <b>bold</b></pre>')).toBe('<pre>a <b>bold</b></pre>')
  })
})

describe('tables', () => {
  const grid = (html) => tableGrid(parseHtml(html).children[0])

  it('fills colspan and rowspan, and finds the header', () => {
    expect(
      grid(
        '<table><thead><tr><th>A</th><th>B</th><th>C</th></tr></thead><tr><td rowspan=2>x</td><td colspan=2>y</td></tr><tr><td>p</td><td>q</td></tr></table>',
      ),
    ).toEqual({
      cells: [
        ['A', 'B', 'C'],
        ['x', 'y', 'y'],
        ['x', 'p', 'q'],
      ],
      header: true,
    })
  })

  it('pads short rows, ignores nested tables, and sees no header in td rows', () => {
    expect(
      grid(
        '<table><tbody><tr><td>1</td><td>2 <table><tr><td>inner</td></tr></table></td></tr><tr><td>3</td></tr></tbody></table>',
      ),
    ).toEqual({
      cells: [
        ['1', '2 inner'],
        ['3', ''],
      ],
      header: false,
    })
    expect(grid('<table></table>')).toEqual({ cells: [], header: false })
    expect(
      grid('<table>\n  <caption>Note</caption>\n  <tr><td>1</td></tr>\n</table>').cells,
    ).toEqual([['1']])
    expect(grid('<table><tr><td rowspan="9" colspan="x">a</td></tr></table>').cells).toEqual([
      ['a'],
    ])
  })

  it('picks a table by number', () => {
    const html =
      '<p>x</p><table><tr><td>1</td></tr></table><div><table><tr><th>2</th></tr></table></div>'
    expect(pickTable(html, 2)).toEqual({ cells: [['2']], header: true })
    expect(() => pickTable(html, 3)).toThrow('There are only 2 tables in this HTML.')
    expect(() => pickTable('<table><tr><td>1</td></tr></table>', 2)).toThrow(
      'There is only 1 table in this HTML.',
    )
    expect(() => pickTable('<p>none</p>', 1)).toThrow('There is no <table> in this HTML.')
    expect(() => pickTable('<table></table>', 1)).toThrow('This table has no rows.')
  })
})

describe('parseHtml and textContent', () => {
  it('refuses empty input', () => {
    expect(() => parseHtml('  ')).toThrow(ToolError)
  })
  it('reads text the way a page shows it', () => {
    const [p] = parseHtml('<p>a<br><img alt="pic"><img><script>x</script>b</p>').children
    expect(textContent(p)).toBe('a\npicb')
  })
})
