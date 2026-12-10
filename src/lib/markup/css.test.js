import { describe, expect, it } from 'vitest'
import { formatCss, minifyCss, parseCss, tokenizeCss } from './css.js'
import { ToolError } from '#toolkit/tool-error.js'

const CSS = `/*! keep */
@import url("a.css");
/* drop */
.a , .b > p ~ span{ color : red ; margin:0 auto !important;background: url( img/x.png ) no-repeat; font: 12px/1.5 "Open Sans", serif }
@media screen and (min-width: 600px) { .c:hover::before { content: "a;b{}"; width: calc(100% - 2px) } }
.d { &:hover { color: blue } .e { top: 0 } }
:is(.x, .y) .z{}
.f{color:red;/* inner */}`

describe('minifyCss', () => {
  it('drops comments and spaces, but never needed ones', () => {
    expect(minifyCss(CSS)).toBe(
      '/*! keep */@import url("a.css");.a,.b>p~span{color:red;margin:0 auto!important;background:url(img/x.png) no-repeat;font:12px/1.5 "Open Sans",serif}' +
        '@media screen and (min-width:600px){.c:hover::before{content:"a;b{}";width:calc(100% - 2px)}}' +
        '.d{&:hover{color:blue}.e{top:0}}:is(.x,.y) .z{}.f{color:red}',
    )
  })

  it('keeps the space in a descendant pseudo-class selector', () => {
    expect(minifyCss('a :hover { x : y }')).toBe('a :hover{x:y}')
  })

  it('keeps escapes and strings with quotes', () => {
    expect(minifyCss(".a\\:b { content: 'it\\'s' }")).toBe(".a\\:b{content:'it\\'s'}")
  })
})

describe('formatCss', () => {
  it('puts each declaration and selector on its own line', () => {
    expect(formatCss(CSS)).toBe(`/*! keep */
@import url("a.css");
/* drop */

.a,
.b > p ~ span {
  color: red;
  margin: 0 auto !important;
  background: url(img/x.png) no-repeat;
  font: 12px/1.5 "Open Sans", serif;
}

@media screen and (min-width: 600px) {
  .c:hover::before {
    content: "a;b{}";
    width: calc(100% - 2px);
  }
}

.d {
  &:hover {
    color: blue;
  }

  .e {
    top: 0;
  }
}

:is(.x, .y) .z {}

.f {
  color: red;
  /* inner */
}`)
  })

  it('indents with any unit and keeps comments inside values', () => {
    expect(formatCss('a{b:c /* why */ d}', '\t')).toBe('a {\n\tb: c /* why */ d;\n}')
  })

  it('puts back the spaces a minifier removed', () => {
    const minified =
      '@media (min-width:600px) and (hover:hover),print{a>b~c,:has(>img){font:1px "A",b!important}}@page :first{margin:0}'
    expect(formatCss(minified)).toBe(`@media (min-width: 600px) and (hover: hover), print {
  a > b ~ c,
  :has(> img) {
    font: 1px "A", b !important;
  }
}

@page :first {
  margin: 0;
}`)
    expect(minifyCss(formatCss(minified))).toBe(minified)
  })

  it('drops comments inside values without gluing tokens together', () => {
    expect(minifyCss('a{margin:1px/**/2px;b:c /* x */ d;e:"f"/**/g}')).toBe(
      'a{margin:1px 2px;b:c d;e:"f"g}',
    )
  })

  it('tells combinators from signs, operators and custom property values', () => {
    const css =
      'a [ title~="x" ] + b,li:nth-child( +5 ),:is( a , + b ){--list : a , b;grid-area:[ start ] / span 2;unicode-range:U+0025-00FF}'
    expect(minifyCss(css)).toBe(
      'a [title~="x"]+b,li:nth-child(+5),:is(a,+b){--list:a , b;grid-area:[start] / span 2;unicode-range:U+0025-00FF}',
    )
    expect(formatCss(css)).toBe(`a [title~="x"] + b,
li:nth-child(+5),
:is(a, +b) {
  --list: a , b;
  grid-area: [start] / span 2;
  unicode-range: U+0025-00FF;
}`)
  })
})

describe('errors', () => {
  it.each([
    ['', 'There is no CSS to read.'],
    ['a { color: red', 'Line 1, column 3: this { is never closed with }.'],
    ['a } b', 'Line 1, column 3: this } closes nothing.'],
    ['a { content: "x }', 'Line 1, column 14: this string is never closed with ".'],
    ["a { content: 'x\n}", "Line 1, column 14: this string is never closed with '."],
    ['/* open', 'Line 1, column 1: this comment is never closed with */.'],
    ['a{b:url(x}', 'Line 1, column 5: this url( is never closed with ).'],
  ])('%j', (text, message) => {
    expect(() => formatCss(text)).toThrow(ToolError)
    expect(() => formatCss(text)).toThrow(message)
  })

  it('reads 200 levels of nesting and refuses more, however many', () => {
    const nested = (levels) => 'a{'.repeat(levels) + 'b:c' + '}'.repeat(levels)
    expect(formatCss(nested(200)).split('\n')).toHaveLength(401)
    expect(minifyCss(nested(200))).toBe(nested(200))
    expect(() => formatCss(nested(201))).toThrow(
      'Line 1, column 402: this { is nested more than 200 levels deep.',
    )
    const hostile = () => minifyCss('{'.repeat(30000))
    expect(hostile).toThrow(ToolError)
    expect(hostile).toThrow('Line 1, column 201: this { is nested more than 200 levels deep.')
  })
})

describe('tokenizeCss and parseCss', () => {
  it('keeps url() whole and splits a lone slash', () => {
    expect(tokenizeCss('url(a//b;c) 1/2').map((t) => t.value)).toEqual([
      'url(a//b;c)',
      ' ',
      '1',
      '/',
      '2',
    ])
  })

  it('builds rules, declarations and comments', () => {
    expect(parseCss('/* c */ a { b: c; }').map((item) => item.type)).toEqual(['comment', 'rule'])
    expect(parseCss('a { /* x */ ; }')[0].children).toEqual([{ type: 'comment', value: '/* x */' }])
  })
})
