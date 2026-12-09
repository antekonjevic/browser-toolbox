import { describe, expect, it } from 'vitest'
import { htmlToJsx } from './html-jsx.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('htmlToJsx', () => {
  it('renames attributes the way React wants them', () => {
    expect(
      htmlToJsx(
        '<label CLASS="a" for="x" tabindex="-1" data-Id="1" ARIA-label="L" accept-charset="utf-8" maxlength="x" unknownThing="1" FOO="2">n</label>',
      ),
    ).toBe(
      '<label className="a" htmlFor="x" tabIndex={-1} data-id="1" aria-label="L" acceptCharset="utf-8" maxLength="x" unknownThing="1" foo="2">n</label>',
    )
  })

  it('puts back the camelCase names of SVG', () => {
    expect(
      htmlToJsx(
        '<svg viewbox="0 0 1 1" stroke-width="2" xlink:href="#a" xmlns:xlink="x"><LINEARGRADIENT gradientUnits="a"/><clippath/></svg>',
      ),
    ).toBe(
      '<svg viewBox="0 0 1 1" strokeWidth="2" xlinkHref="#a" xmlnsXlink="x">\n  <linearGradient gradientUnits="a" />\n  <clipPath />\n</svg>',
    )
  })

  it('writes style as an object and handlers as functions', () => {
    expect(
      htmlToJsx(
        '<p style="color: red; font-size:12px; opacity: .5; --gap: 4px; /* c */" onclick=" save(event); " ONDBLCLICK="x()" style2="" onwhatever="y">a</p>',
      ),
    ).toBe(
      "<p style={{ color: 'red', fontSize: '12px', opacity: 0.5, '--gap': '4px' }} onClick={(event) => { save(event); }} onDoubleClick={(event) => { x() }} style2=\"\" onwhatever=\"y\">a</p>",
    )
    expect(htmlToJsx('<p style=" ">a</p>')).toBe('<p>a</p>')
    expect(() => htmlToJsx('<p style="color red">a</p>')).toThrow(
      'The attribute style="color red" could not be read. Line 1, column 1',
    )
  })

  it('handles boolean attributes and form values', () => {
    expect(
      htmlToJsx(
        '<input type="checkbox" checked disabled value="x"><option selected value="1">a</option><a download>b</a>',
      ),
    ).toBe(
      '<>\n  <input type="checkbox" defaultChecked disabled defaultValue="x" />\n  <option selected value="1">a</option>\n  <a download="">b</a>\n</>',
    )
  })

  it('quotes attribute values so JSX reads them the same', () => {
    expect(
      htmlToJsx(
        `<a title='say "hi"' data-a="it's" data-b="a &amp;lt; b" data-c="'&quot;" data-d="x\ny">l</a>`,
      ),
    ).toBe(
      `<a title='say "hi"' data-a="it's" data-b={"a &lt; b"} data-c={"'\\""} data-d={"x\\ny"}>l</a>`,
    )
  })

  it('escapes text and keeps the no-break space', () => {
    expect(htmlToJsx('<p> a &lt;b&gt; {c} &amp;\n  &nbsp;d&nbsp; </p>')).toBe(
      '<p>a &lt;b&gt; &#123;c&#125; &amp; &nbsp;d&nbsp;</p>',
    )
  })

  it('closes empty and void elements, and turns comments into JSX comments', () => {
    expect(htmlToJsx('<div><br><img src="a"><span></span><!-- a */ b --></div>')).toBe(
      '<div>\n  <br /><img src="a" /><span />\n  {/* a * / b */}\n</div>',
    )
  })

  it('keeps the text of pre, textarea, script and style as written', () => {
    expect(
      htmlToJsx(
        '<div><pre>\n a `b` ${c} \\d\n<b>e</b><!-- f --><!DOCTYPE x></pre><pre><code>x</code></pre><pre></pre><textarea rows="2">\na\nb</textarea><textarea>p</textarea><textarea>"q"</textarea><textarea></textarea><style>.a { top: 0 }</style><script>if (a < b) { go() }</script><script src="a.js"> </script></div>',
      ),
    ).toBe(
      [
        '<div>',
        '  <pre>{` a \\`b\\` \\${c} \\\\d',
        '`}<b>{`e`}</b>{/* f */}</pre>',
        '  <pre><code>{`x`}</code></pre>',
        '  <pre />',
        '  <textarea rows={2} defaultValue={`a',
        'b`} />',
        '  <textarea defaultValue="p" />',
        '  <textarea defaultValue={`"q"`} />',
        '  <textarea />',
        '  <style>{`.a { top: 0 }`}</style>',
        '  <script>{`if (a < b) { go() }`}</script>',
        '  <script src="a.js" />',
        '</div>',
      ].join('\n'),
    )
  })

  it('lays out blocks on their own lines and inline content on one', () => {
    expect(htmlToJsx('<ul>\n<li>a</li> <li><a href="#">b</a>\n   c </li></ul>')).toBe(
      '<ul>\n  <li>a</li>\n  <li><a href="#">b</a> c</li>\n</ul>',
    )
  })

  it("writes {' '} where a line break would swallow a space that shows", () => {
    expect(
      htmlToJsx(
        '<div><button><svg><path/> <path/></svg> Save</button> <button><i>x</i><div>y</div></button>\n<p>p</p> tail <svg/><!-- c --> <svg/> </div>',
      ),
    ).toBe(
      [
        '<div>',
        '  <button>',
        '    <svg>',
        '      <path />',
        '      <path />',
        "    </svg>{' '}",
        '    Save',
        "  </button>{' '}",
        '  <button>',
        '    <i>x</i>',
        '    <div>y</div>',
        '  </button>',
        '  <p>p</p>',
        "  tail{' '}",
        '  <svg />',
        '  {/* c */}',
        '  <svg />',
        '</div>',
      ].join('\n'),
    )
    // No space in the source, none in the JSX.
    expect(htmlToJsx('<div>a<svg><g/></svg><svg><g/></svg>b</div>')).toBe(
      '<div>\n  a\n  <svg>\n    <g />\n  </svg>\n  <svg>\n    <g />\n  </svg>\n  b\n</div>',
    )
  })

  it('breaks a long row of elements between the elements', () => {
    const controls =
      '<label for="email">Email address</label> <input type="email" id="email"> <button type="submit">Send</button>'
    expect(htmlToJsx(`<form>${controls}</form>`)).toBe(
      [
        '<form>',
        '  <label htmlFor="email">Email address</label>{\' \'}',
        '  <input type="email" id="email" />{\' \'}',
        '  <button type="submit">Send</button>',
        '</form>',
      ].join('\n'),
    )
    expect(htmlToJsx(`<div><p>a</p> ${controls} <p>b</p></div>`)).toBe(
      [
        '<div>',
        '  <p>a</p>',
        '  <label htmlFor="email">Email address</label>{\' \'}',
        '  <input type="email" id="email" />{\' \'}',
        '  <button type="submit">Send</button>',
        '  <p>b</p>',
        '</div>',
      ].join('\n'),
    )
    // A long sentence has no such place, and stays whole.
    const sentence = `<p>${'word '.repeat(20)}<b>bold</b> ${'word '.repeat(5)}</p>`
    expect(htmlToJsx(sentence).split('\n')).toHaveLength(1)
    expect(
      htmlToJsx(`<div><p>a</p>${'word '.repeat(20)}<b>bold</b></div>`).split('\n'),
    ).toHaveLength(4)
  })

  it('wraps several top-level nodes in a fragment and drops the doctype', () => {
    expect(htmlToJsx('<!DOCTYPE html>\n<p>one</p>\n<p>two</p>')).toBe(
      '<>\n  <p>one</p>\n  <p>two</p>\n</>',
    )
    expect(htmlToJsx('just text')).toBe('<>\n  just text\n</>')
    expect(htmlToJsx('<!-- c --><p>a</p>')).toBe('<>\n  {/* c */}\n  <p>a</p>\n</>')
    expect(htmlToJsx('<div><!DOCTYPE html><p>a</p></div>')).toBe('<div>\n  <p>a</p>\n</div>')
  })

  it('can wrap the result in a component', () => {
    expect(htmlToJsx('<div><p>a</p></div>', { component: true })).toBe(
      'export default function Component() {\n  return (\n    <div>\n      <p>a</p>\n    </div>\n  )\n}',
    )
    expect(htmlToJsx('a<p>b</p>', { component: true })).toBe(
      'export default function Component() {\n  return (\n    <>\n      a\n      <p>b</p>\n    </>\n  )\n}',
    )
  })

  it('rejects input with nothing to convert', () => {
    expect(() => htmlToJsx(' ')).toThrow(ToolError)
    expect(() => htmlToJsx('<!DOCTYPE html>')).toThrow('There are no elements or text')
  })
})
