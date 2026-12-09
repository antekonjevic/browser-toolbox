import { describe, expect, it } from 'vitest'
import { cssTree } from './css.js'
import { cssToJs } from './css-js.js'
import { jsKey, jsString, styleKey, styleValue } from './style-object.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('cssTree', () => {
  it('gives rules, declarations, statements and comments', () => {
    expect(
      cssTree(
        '@import "a.css";/* c */.a,.b>p{COLOR:red!important;--Main:  1px}@media (min-width:1px){a{}}',
      ),
    ).toEqual([
      { type: 'statement', text: '@import "a.css"' },
      { type: 'comment', value: '/* c */' },
      {
        type: 'rule',
        atRule: false,
        head: '.a, .b > p',
        selectors: ['.a', '.b > p'],
        children: [
          { type: 'declaration', property: 'color', value: 'red !important' },
          { type: 'declaration', property: '--Main', value: '1px' },
        ],
      },
      {
        type: 'rule',
        atRule: true,
        head: '@media (min-width: 1px)',
        selectors: [],
        children: [{ type: 'rule', atRule: false, head: 'a', selectors: ['a'], children: [] }],
      },
    ])
  })

  it.each([
    ['a { color red }', 'Line 1, column 5: “color red” is not a declaration'],
    ['a {\n  : red }', 'Line 2, column 3: “: red” is not a declaration'],
    ['a { color: }', 'Line 1, column 5: “color:” is not a declaration'],
    ['{ color: red }', 'Line 1, column 1: this block has no selector before it.'],
  ])('rejects %j', (css, message) => {
    expect(() => cssTree(css)).toThrow(ToolError)
    expect(() => cssTree(css)).toThrow(message)
  })
})

describe('style objects', () => {
  it('names properties the way React does', () => {
    expect(styleKey('font-size')).toBe('fontSize')
    expect(styleKey('-webkit-line-clamp')).toBe('WebkitLineClamp')
    expect(styleKey('-ms-grid-columns')).toBe('msGridColumns')
    expect(styleKey('--brand-color')).toBe('--brand-color')
    expect(styleKey('grid-template-columns')).toBe('gridTemplateColumns')
  })

  it('writes a number only where it means the same', () => {
    expect(styleValue('opacity', '0.5')).toBe(0.5)
    expect(styleValue('opacity', '.5')).toBe(0.5)
    expect(styleValue('z-index', '-1')).toBe(-1)
    expect(styleValue('line-height', '1.')).toBe(1)
    expect(styleValue('margin', '0')).toBe(0)
    // A bare 8 is not a valid width; as a number it would turn into 8px.
    expect(styleValue('width', '8')).toBe('8')
    expect(styleValue('width', '8px')).toBe('8px')
    expect(styleValue('flex', '1 1 0')).toBe('1 1 0')
  })

  it('quotes strings and keys', () => {
    expect(jsString("it's a \\ \n\r\u2028\u2029")).toBe("'it\\'s a \\\\ \\n\\r\\u2028\\u2029'")
    expect(jsKey('color')).toBe('color')
    expect(jsKey('$x_1')).toBe('$x_1')
    expect(jsKey('.a')).toBe("'.a'")
    expect(jsKey('1a')).toBe("'1a'")
  })
})

describe('cssToJs', () => {
  it('turns rules into nested objects', () => {
    expect(
      cssToJs(`/* Button */
.button, a.button:hover { display: flex; padding: 4px 8px; line-height: 1.5; margin: 0 auto !important; -webkit-box-flex: 1 }
@media (min-width: 600px) { .button { font-family: "Open Sans", serif; /* wide */ } }
.empty {}`),
    ).toBe(`const styles = {
  /* Button */
  '.button, a.button:hover': {
    display: 'flex',
    padding: '4px 8px',
    lineHeight: 1.5,
    margin: '0 auto !important',
    WebkitBoxFlex: '1',
  },
  '@media (min-width: 600px)': {
    '.button': {
      fontFamily: '"Open Sans", serif',
      /* wide */
    },
  },
  '.empty': {},
}`)
  })

  it('reads bare declarations as one style object', () => {
    expect(cssToJs('color: red; font-size: 12px; --gap: 4px; opacity: 0')).toBe(
      "const styles = {\n  color: 'red',\n  fontSize: '12px',\n  '--gap': '4px',\n  opacity: 0,\n}",
    )
  })

  it('keeps every value of a repeated key', () => {
    expect(
      cssToJs(
        '@import "a.css"; @import url(b.css); @charset "utf-8"; .a { display: -webkit-box; display: flex } .b { top: 0 } .a { display: grid; color: red } @font-face { font-family: A }',
      ),
    ).toBe(`const styles = {
  '@import': ['"a.css"', 'url(b.css)'],
  '@charset': '"utf-8"',
  '.a': {
    display: ['-webkit-box', 'flex', 'grid'],
    color: 'red',
  },
  '.b': {
    top: 0,
  },
  '@font-face': {
    fontFamily: 'A',
  },
}`)
  })

  it('keeps a property and a selector with the same name apart', () => {
    expect(cssToJs('a { color: red; color { top: 0 } }')).toBe(
      "const styles = {\n  a: {\n    color: 'red',\n    color: {\n      top: 0,\n    },\n  },\n}",
    )
  })

  it('reports CSS errors with their place', () => {
    expect(() => cssToJs('a { color: red')).toThrow('Line 1, column 3: this { is never closed')
    expect(() => cssToJs('  ')).toThrow(ToolError)
  })
})
