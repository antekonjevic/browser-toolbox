import { describe, expect, it } from 'vitest'
import { formatXml, parseXml, tokenizeXml, valueToXml, xmlToValue } from './xml.js'
import { typedValue } from './csv.js'
import { ToolError } from '#toolkit/tool-error.js'

// Accepted (true) or refused (false) by Python's expat parser.
const EXPAT = [
  ['<a/>', true],
  ['<a><b></a>', false],
  ['<a>', false],
  ['<a></a><b/>', false],
  ['text', false],
  ['<a>x & y</a>', false],
  ['<a>&nbsp;</a>', false],
  ['<a x=1/>', false],
  ['<a x="1" x="2"/>', false],
  ['<a x="1"y="2"/>', false],
  ['</a>', false],
  ['<1a/>', false],
  ['<a><!-- x </a>', false],
  ['<a x="<"/>', false],
  ['x<a/>', false],
  ['<a/>x', false],
  ['<a>&#0;</a>', false],
  ['<a>&#x41;&#65;&lt;</a>', true],
  ['<?xml version="1.0"?><a b=\'&quot;\'/>', true],
  ['<a><![CDATA[ <&> ]]></a>', true],
  ['<a:b xmlns:a="u"/>', true],
  ['<a>]]></a>', false],
  ['<a\n  x="1"\n/>', true],
  ['<a></a >', true],
  ['< a/>', false],
  ['<a/><!-- after -->', true],
  ['<a>&amp</a>', false],
  ['<é/>', true],
  ['<a>\u0001</a>', false],
]

const LIBRARY = `<?xml version="1.0"?>
<!-- c -->
<library xmlns:x="urn:x">
  <book id="1" lang='en'><title>A &amp; B</title><year>1999</year></book>
  <book id="2"><title><![CDATA[<raw>]]></title></book>
  <note>mixed <b>bold</b> text</note>
  <empty/>
</library>`

describe('parseXml', () => {
  it.each(EXPAT)('%j: well-formed is %s, as expat says', (text, ok) => {
    if (ok) expect(() => parseXml(text)).not.toThrow()
    else expect(() => parseXml(text)).toThrow(ToolError)
  })

  it.each([
    ['', 'There is no XML to read.'],
    ['<!-- only a comment -->', 'There is no root element.'],
    ['<a><b></a>', 'Line 1, column 7: </a> does not match <b> (opened at line 1, column 4).'],
    ['<a>\n  <b>', 'Line 2, column 3: <b> is never closed.'],
    [
      '<a></a><b/>',
      'Line 1, column 8: there can be only one root element, but <b> comes after it.',
    ],
    ['<a/>\n  x', 'Line 2, column 3: there is text outside the root element.'],
    ['<a>x & y</a>', 'Line 1, column 6: a bare & must be written &amp;.'],
    ['<a>&nbsp;</a>', 'Line 1, column 4: &nbsp; is not defined in XML'],
    ['<a>&#1;</a>', 'Line 1, column 4: &#1; is not a character XML allows.'],
    ['<a>\u0001</a>', 'Line 1, column 4: the character U+0001 is not allowed in XML.'],
    ['<a>]]></a>', 'Line 1, column 4: ]]> may only end a CDATA section; write ]]&gt;.'],
    ['<a x=1/>', 'Line 1, column 4: attributes of <a> must look like name="value".'],
    ['<a 1x="1"/>', 'Line 1, column 4: “1x” is not a valid attribute name.'],
    ['<a x="1" x="2"/>', 'Line 1, column 10: <a> has the attribute “x” twice.'],
    ['<a x="1"y="2"/>', 'Line 1, column 9: a space must separate the attributes of <a>.'],
    ['<a x="1', 'Line 1, column 4: the value of “x” is never closed with ".'],
    ['<a x="1"', 'Line 1, column 1: the tag <a> is never closed with >.'],
    ['<a x="<"/>', 'Line 1, column 7: attribute values cannot contain <; write &lt;.'],
    ['</a>', 'Line 1, column 1: </a> closes nothing.'],
    ['<a></a', 'Line 1, column 4: an end tag must look like </name>.'],
    ['<1a/>', 'Line 1, column 1: “<1a” does not start a valid tag; write a literal < as &lt;.'],
    ['<a> < b</a>', 'Line 1, column 5: “<” does not start a valid tag'],
    ['<a><!-- x </a>', 'Line 1, column 8: this comment is never closed with -->.'],
    ['<a><![CDATA[x</a>', 'Line 1, column 13: this CDATA section is never closed with ]]>.'],
    [
      '<?xml version="1.0"',
      'Line 1, column 3: this processing instruction is never closed with ?>.',
    ],
    ['<!DOCTYPE a [ <!ENTITY e "x">', 'Line 1, column 1: this DOCTYPE is never closed with >.'],
  ])('%j', (text, message) => {
    expect(() => parseXml(text)).toThrow(ToolError)
    expect(() => parseXml(text)).toThrow(message)
  })

  it('reads a DOCTYPE with an internal subset, and astral characters', () => {
    const document = parseXml('<!DOCTYPE a [<!ENTITY e "x">]><a>😀&#x1F600;</a>')
    expect(document.children.map((child) => child.type)).toEqual(['doctype', 'element'])
    expect(document.children[1].children[0].value).toBe('😀😀')
  })

  it('tokenizes with positions', () => {
    expect(tokenizeXml('﻿<a b="&lt;">x</a>').map((t) => [t.type, t.start])).toEqual([
      ['open', 1],
      ['text', 13],
      ['close', 14],
    ])
  })
})

describe('xmlToValue', () => {
  it('maps attributes, repeated elements, CDATA and mixed text', () => {
    expect(xmlToValue(LIBRARY)).toEqual({
      library: {
        '@xmlns:x': 'urn:x',
        book: [
          { '@id': '1', '@lang': 'en', title: 'A & B', year: '1999' },
          { '@id': '2', title: '<raw>' },
        ],
        note: { b: 'bold', '#text': 'mixed text' },
        empty: '',
      },
    })
  })

  it('keeps text next to attributes as #text', () => {
    expect(xmlToValue('<a k="1"> x </a>')).toEqual({ a: { '@k': '1', '#text': ' x ' } })
  })

  it('converts types when asked, and repeats more than twice', () => {
    expect(xmlToValue('<r n="2"><v>1</v><v>true</v><v/><v> x </v></r>', typedValue)).toEqual({
      r: { '@n': 2, v: [1, true, null, ' x '] },
    })
  })
})

describe('valueToXml', () => {
  it('writes the value back', () => {
    expect(valueToXml(xmlToValue(LIBRARY))).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<library xmlns:x="urn:x">
  <book id="1" lang="en">
    <title>A &amp; B</title>
    <year>1999</year>
  </book>
  <book id="2">
    <title>&lt;raw&gt;</title>
  </book>
  <note>
    mixed text
    <b>bold</b>
  </note>
  <empty/>
</library>`)
  })

  it.each([
    [{ a: 1, b: [1, 2] }, '<root>\n  <a>1</a>\n  <b>1</b>\n  <b>2</b>\n</root>'],
    [[1, { x: null }], '<root>\n  <item>1</item>\n  <item>\n    <x/>\n  </item>\n</root>'],
    [{ list: [1, 2] }, '<root>\n  <list>1</list>\n  <list>2</list>\n</root>'],
    [{ m: [[1, 2]] }, '<root>\n  <m>\n    <item>1</item>\n    <item>2</item>\n  </m>\n</root>'],
    [
      { a: { '@k': 'say "hi" & <go>', '#text': 'x<y' } },
      '<a k="say &quot;hi&quot; &amp; &lt;go&gt;">x&lt;y</a>',
    ],
    [{ a: { '@k': true } }, '<a k="true"/>'],
    [{ a: { '@k': null } }, '<a k=""/>'],
    [{ a: { '#text': 'note', b: false } }, '<a>\n  note\n  <b>false</b>\n</a>'],
    [{ a: { '#text': '' } }, '<a/>'],
    [{ '@only': 1 }, '<root only="1"/>'],
    ['text', '<root>text</root>'],
    [{ a: '' }, '<a/>'],
  ])('%j', (value, xml) => {
    expect(valueToXml(value)).toBe(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`)
  })

  it.each([
    [{ 'first name': 'Ada' }, '“first name” cannot be an XML name.'],
    [{ a: { '@1x': 'y' } }, '“1x” cannot be an XML name.'],
    [{ a: { '@k': { nested: 1 } } }, 'The attribute “@k” must be text, a number or true/false.'],
  ])('rejects %j', (value, message) => {
    expect(() => valueToXml(value)).toThrow(message)
  })
})

describe('formatXml', () => {
  it('re-indents, keeping text, quotes and CDATA as written', () => {
    expect(formatXml(LIBRARY)).toBe(`<?xml version="1.0"?>
<!-- c -->
<library xmlns:x="urn:x">
  <book id="1" lang='en'>
    <title>A &amp; B</title>
    <year>1999</year>
  </book>
  <book id="2">
    <title><![CDATA[<raw>]]></title>
  </book>
  <note>
    mixed
    <b>bold</b>
    text
  </note>
  <empty/>
</library>`)
  })

  it('indents with any unit and empties empty elements', () => {
    expect(formatXml('<a><b></b><c>\n</c></a>', '\t')).toBe('<a>\n\t<b/>\n\t<c/>\n</a>')
  })
})
