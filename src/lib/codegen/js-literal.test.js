import { describe, expect, it } from 'vitest'
import { readConfigObject, readJsValue } from './js-literal.js'
import { ToolError } from '#toolkit/tool-error.js'

const string = (value) => ({ type: 'string', value })
const number = (value) => ({ type: 'number', value })
const raw = (text) => ({ type: 'raw', text })
const object = (members) => ({
  type: 'object',
  members: Object.entries(members).map(([key, value]) => ({ key, value })),
})

describe('readJsValue', () => {
  it.each([
    ["'single'", string('single')],
    ['"double"', string('double')],
    ['`template`', string('template')],
    ['42', number('42')],
    ['-1.5e3', number('-1.5e3')],
    ['.5', number('.5')],
    ['0xff', number('0xff')],
    ['true', { type: 'boolean', value: true }],
    ['false', { type: 'boolean', value: false }],
    ['null', { type: 'null', value: null }],
    ['[]', { type: 'array', items: [] }],
    ['{}', { type: 'object', members: [] }],
    [
      "[1, 'a', , [2],]",
      { type: 'array', items: [number('1'), string('a'), { type: 'array', items: [number('2')] }] },
    ],
  ])('reads the literal %s', (text, expected) => {
    expect(readJsValue(text)).toEqual(expected)
  })

  it('reads the escapes of a string', () => {
    expect(readJsValue(String.raw`'it\'s \n\t \\ A \x42 \u{1F600} \q'`)).toEqual(
      string("it's \n\t \\ A B 😀 q"),
    )
    expect(readJsValue("'one \\\ntwo'")).toEqual(string('one two'))
    expect(readJsValue('`a \\` b\nc`')).toEqual(string('a ` b\nc'))
  })

  it.each([
    'colors.blue',
    "require('tailwindcss/colors')",
    "'a' + 'b'",
    '[1, 2].concat(3)',
    '{ a: 1 }.a',
    '`a ${b + `c ${d}`} e`',
    '({ theme }) => ({ a: theme("x"), b: [1, 2] })',
    'function () { return { a: "}" } }',
    'nullable',
    'trueish',
    '1px',
    '(1, 2)',
  ])('keeps %s as source text', (text) => {
    expect(readJsValue(`[${text}, 1]`)).toEqual({ type: 'array', items: [raw(text), number('1')] })
  })

  it('reads the keys of an object in every form', () => {
    expect(
      readJsValue(`{
        plain: 1,
        'quoted-key': 2,
        "double": 3,
        18: 4,
        $dollar: 5,
        ...spread,
        [computed]: 6,
        shorthand,
        method() { return { a: 1 } },
        last: 7
      }`),
    ).toEqual({
      type: 'object',
      members: [
        { key: 'plain', value: number('1') },
        { key: 'quoted-key', value: number('2') },
        { key: 'double', value: number('3') },
        { key: '18', value: number('4') },
        { key: '$dollar', value: number('5') },
        { key: null, value: raw('...spread') },
        { key: null, value: raw('[computed]: 6') },
        { key: null, value: raw('shorthand') },
        { key: null, value: raw('method() { return { a: 1 } }') },
        { key: 'last', value: number('7') },
      ],
    })
  })

  it('steps over comments', () => {
    expect(readJsValue('/* a */ { // b\n a: /* c */ 1, // d\n b: 2 /* e */ } // f')).toEqual(
      object({ a: number('1'), b: number('2') }),
    )
    expect(() => readJsValue('[1 // to the end')).toThrow(/never closed with ]/)
  })

  it('reads from an offset', () => {
    expect(readJsValue('x = [1]', 4)).toEqual({ type: 'array', items: [number('1')] })
  })

  it.each([
    ["{ a: 'never closed }", "Line 1, column 6: this string is never closed with '."],
    ["{ a: 'two\nlines' }", "Line 1, column 6: this string is never closed with '."],
    ['{ a: `never closed }', 'Line 1, column 6: this string is never closed with `.'],
    ["{ a: 'ends with \\", "Line 1, column 6: this string is never closed with '."],
    ['{ a: 1', 'Line 1, column 1: this { is never closed with }.'],
    ['{ a: 1 ]', 'Line 1, column 1: this { is never closed with }.'],
    ['{ a: (1 }', 'Line 1, column 6: this ( is never closed with ).'],
    ['[1, 2', 'Line 1, column 1: this [ is never closed with ].'],
    ['{ a: [1, 2 }', 'Line 1, column 6: this [ is never closed with ].'],
    ['{ a: fn(1, [2) }', 'Line 1, column 12: this [ is never closed with ].'],
    ['{ a: }', 'Line 1, column 6: a value is expected here.'],
    ['{\n  a: /* never closed', 'Line 2, column 6: this comment is never closed with */.'],
    ['', 'Line 1, column 1: a value is expected here.'],
  ])('rejects %j', (text, message) => {
    expect(() => readJsValue(text)).toThrow(new ToolError(message))
  })
})

describe('nesting', () => {
  const nested = (open, close, levels) => open.repeat(levels) + '1' + close.repeat(levels)

  it('reads 200 levels of brackets and refuses more, however many', () => {
    expect(readJsValue(nested('[', ']', 200)).type).toBe('array')
    expect(readJsValue(nested('{a:', '}', 200)).type).toBe('object')
    expect(readJsValue(`fn${nested('(', ')', 200)}`).type).toBe('raw')
    expect(() => readJsValue(nested('[', ']', 201))).toThrow(
      'Line 1, column 201: this [ is nested more than 200 levels deep.',
    )
    expect(() => readJsValue(`fn${nested('(', ')', 201)}`)).toThrow(
      'Line 1, column 203: this ( is nested more than 200 levels deep.',
    )
    for (const hostile of ['{'.repeat(30000), '{a:'.repeat(30000), '['.repeat(30000)]) {
      expect(() => readJsValue(hostile)).toThrow(ToolError)
      expect(() => readJsValue(hostile)).toThrow(/nested more than 200 levels deep/)
    }
  })

  it('counts levels, not brackets: many side by side are fine', () => {
    expect(readJsValue(`[${'[1],'.repeat(1000)}]`).items).toHaveLength(1000)
  })
})

describe('readConfigObject', () => {
  const expected = object({ a: number('1') })

  it.each([
    ['module.exports = { a: 1 }'],
    ['export default { a: 1 }'],
    ["import type { Config } from 'x'\nexport default { a: 1 } satisfies Config"],
    ['export default defineConfig({ a: 1 })'],
    ['module.exports = plugins.withDefaults( { a: 1 } )'],
    ["import type { Config } from 'x'\nconst config: Config = { a: 1 }\nexport default config"],
    ['const $c = { a: 1 }\nmodule.exports = $c;'],
    ['let config = { a: 1 } satisfies Config\nexport default config satisfies Config'],
    ['const config = { a: 1 }\nexport default config as Config'],
    ['{ a: 1 }'],
    ['// a comment first\n{ a: 1 }'],
    ['const config = { a: 1 }'],
    ['var first = 5\nconst config = { a: 1 }'],
    ['module.exports = missing\nconst other = { a: 1 }'],
    ['export default [1]\nconst other = { a: 1 }'],
  ])('finds the object in %j', (text) => {
    expect(readConfigObject(text)).toEqual(expected)
  })

  it.each([
    ['', 'There is no config to read.'],
    ['  \n', 'There is no config to read.'],
    ['hello', 'No config object was found. Paste the config file, or the object it exports.'],
    [
      'export default 5',
      'No config object was found. Paste the config file, or the object it exports.',
    ],
    [
      'x'.repeat(5000),
      'No config object was found. Paste the config file, or the object it exports.',
    ],
    ['module.exports = { a: 1', 'Line 1, column 18: this { is never closed with }.'],
  ])('rejects %j', (text, message) => {
    expect(() => readConfigObject(text)).toThrow(new ToolError(message))
  })
})
