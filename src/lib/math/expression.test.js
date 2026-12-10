import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { evaluate, evaluateLines, formatValue } from './expression.js'

const value = (line, options) => evaluate(line, new Map(), options).value

describe('evaluate', () => {
  it.each([
    ['2 + 2', 4],
    ['7 - 10', -3],
    ['6 * 7', 42],
    ['1 / 4', 0.25],
    ['2 + 3 * 4', 14],
    ['(2 + 3) * 4', 20],
    ['10 - 4 - 3', 3],
    ['100 / 10 / 5', 2],
    ['2 ^ 10', 1024],
    ['2 ** 10', 1024],
    ['2 ^ 3 ^ 2', 512],
    ['-2 ^ 2', -4],
    ['(-2) ^ 2', 4],
    ['2 ^ -1', 0.5],
    ['2 ^ +2', 4],
    ['10 - -3', 13],
    ['+5', 5],
    ['--5', 5],
    ['1.5e3', 1500],
    ['2E-2', 0.02],
    ['.5 + .25', 0.75],
    ['5.', 5],
    ['  12  ', 12],
  ])('%s is %d', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 12)
  })

  it.each([
    ['2 \u{d7} 3', 6],
    ['6 \u{f7} 4', 1.5],
    ['5 \u{2212} 7', -2],
    ['5 \u{2013} 7', -2],
    ['2 \u{b7} 3', 6],
    ['2 \u{22c5} 3', 6],
    ['\u{221a}9', 3],
    ['\u{221a}(16) + 1', 5],
    ['2\u{221a}9', 6],
    ['2\u{3c0}', 2 * Math.PI],
  ])('reads the signs of %s', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 12)
  })

  it.each([
    ['2pi', 2 * Math.PI],
    ['2 pi', 2 * Math.PI],
    ['3(4 + 1)', 15],
    ['(1 + 2)(3 + 4)', 21],
    ['2 sqrt(9)', 6],
    ['6 / 2(1 + 2)', 9],
    ['2e', 2 * Math.E],
  ])('multiplies without a sign in %s', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 12)
  })

  it.each([
    ['10 % 3', 1],
    ['10 mod 3', 1],
    ['-7 % 3', 2],
    ['-7 mod 3', 2],
    ['7 mod -3', -2],
    ['-7 mod -3', -1],
    ['-6 mod 3', 0],
    ['mod(-1, 12)', 11],
    ['5.5 mod 2', 1.5],
    ['10 % (2 + 1)', 1],
    ['2 * 10 % 3', 2],
    ['50%', 0.5],
    ['200 + 10%', 220],
    ['200 - 10%', 180],
    ['200 * 10%', 20],
    ['10% * 200', 20],
    ['20% of 50', 10],
    ['50% + 1', 1.5],
    ['200 + (10%)', 200.1],
    ['200 + 100%!', 201],
    ['100 + 10% + 10%', 121],
    ['50% - 10', -9.5],
    ['3 of 4', 12],
  ])('reads the percent sign in %s', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 12)
  })

  it.each([
    ['5!', 120],
    ['0!', 1],
    ['3!!', 720],
    ['2 * 3!', 12],
    ['2 ^ 3!', 64],
    ['-3!', -6],
    ['170!', 7.257415615307994e306],
  ])('works out the factorial in %s', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 6)
  })

  it.each([
    ['pi', Math.PI],
    ['PI', Math.PI],
    ['e', Math.E],
    ['tau', 2 * Math.PI],
    ['phi', 1.618033988749895],
  ])('knows %s', (line, expected) => {
    expect(value(line)).toBe(expected)
  })

  it.each(
    [
      ['sqrt(16)', 4],
      ['SQRT(16)', 4],
      ['cbrt(27)', 3],
      ['root(32, 5)', 2],
      ['root(-8, 3)', -2],
      ['abs(-3.5)', 3.5],
      ['sign(-9)', -1],
      ['round(2.5)', 3],
      ['round(-2.5)', -3],
      ['round(3.14159, 2)', 3.14],
      ['round(1.005, 2)', 1.01],
      ['round(1234, -2)', 1200],
      ['floor(-1.5)', -2],
      ['ceil(1.2)', 2],
      ['trunc(-1.7)', -1],
      ['exp(1)', Math.E],
      ['ln(e)', 1],
      ['log(1000)', 3],
      ['log(8, 2)', 3],
      ['log10(0.01)', -2],
      ['log2(1024)', 10],
      ['pow(2, 8)', 256],
      ['mod(10, 4)', 2],
      ['min(3, 1, 2)', 1],
      ['max(3, 1, 2)', 3],
      ['max(7)', 7],
      ['sum(1, 2, 3, 4)', 10],
      ['avg(1, 2, 3, 4)', 2.5],
      ['mean(10, 20)', 15],
      ['hypot(3, 4)', 5],
      ['gcd(12, 18)', 6],
      ['gcd(12, 18, 8)', 2],
      ['gcd(-12, 18)', 6],
      ['gcd(0, 5)', 5],
      ['lcm(4, 6)', 12],
      ['lcm(4, 6, 10)', 60],
      ['lcm(0, 6)', 0],
      ['fact(5)', 120],
      ['ncr(5, 2)', 10],
      ['ncr(52, 5)', 2598960],
      ['ncr(5, 0)', 1],
      ['ncr(3, 5)', 0],
      ['npr(5, 2)', 20],
      ['deg(pi)', 180],
      ['rad(180)', Math.PI],
      ['max(1, 2) + min(3, 4)', 5],
      ['sqrt(sqrt(16))', 2],
      ['max()', NaN],
    ].slice(0, -1),
  )('works out %s', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 10)
  })

  it.each([
    ['sin(0)', 0],
    ['sin(pi)', 0],
    ['sin(pi / 2)', 1],
    ['cos(pi)', -1],
    ['cos(pi / 2)', 0],
    ['tan(pi / 4)', 1],
    ['asin(1)', Math.PI / 2],
    ['acos(1)', 0],
    ['atan(1) * 4', Math.PI],
    ['sinh(0)', 0],
    ['cosh(0)', 1],
    ['tanh(0)', 0],
  ])('works out %s in radians', (line, expected) => {
    expect(value(line)).toBeCloseTo(expected, 12)
  })

  it.each([
    ['sin(30)', 0.5],
    ['sin(180)', 0],
    ['cos(60)', 0.5],
    ['cos(90)', 0],
    ['tan(45)', 1],
    ['tan(180)', 0],
    ['asin(0.5)', 30],
    ['acos(0)', 90],
    ['atan(1)', 45],
    ['sinh(0)', 0],
  ])('works out %s in degrees', (line, expected) => {
    expect(value(line, { degrees: true })).toBeCloseTo(expected, 12)
  })

  it('sets and uses names', () => {
    const names = new Map()
    expect(evaluate('x = 3', names)).toEqual({ value: 3, name: 'x' })
    expect(evaluate('Total_2 = x ^ 2 + 1', names)).toEqual({ value: 10, name: 'total_2' })
    expect(evaluate('2x + total_2', names)).toEqual({ value: 16, name: null })
    expect(names.get('x')).toBe(3)
  })

  it.each([
    ['', 'The line stops where a number should be.'],
    ['2 +', 'The line stops where a number should be.'],
    ['x =', 'The line stops where a number should be.'],
    ['sqrt(', 'The line stops where a number should be.'],
    ['* 2', '\u{201c}*\u{201d} is in a place where a number should be.'],
    ['= 3', '\u{201c}=\u{201d} is in a place where a number should be.'],
    ['2 + )', '\u{201c})\u{201d} is in a place where a number should be.'],
    ['(1 + 2', 'A closing bracket is missing.'],
    ['max(1, 2', 'A closing bracket is missing after max(.'],
    ['1 + 2)', 'A closing bracket has no opening one.'],
    ['2 3', '\u{201c}3\u{201d} is in a place where a sign should be.'],
    ['1, 2', '\u{201c},\u{201d} is in a place where a sign should be.'],
    ['2 = 3', '\u{201c}=\u{201d} is in a place where a sign should be.'],
    ['1 / 0', 'Division by zero.'],
    ['5 % 0', 'Division by zero.'],
    ['mod(5, 0)', 'Division by zero.'],
    ['sqrt(-1)', 'no result among the real numbers'],
    ['\u{221a}-4', 'no result among the real numbers'],
    ['ln(-1)', 'no result among the real numbers'],
    ['asin(2)', 'no result among the real numbers'],
    ['tan(pi / 2)', 'no result among the real numbers'],
    ['tan(-3 pi / 2)', 'no result among the real numbers'],
    ['(-8) ^ 0.5', 'no result among the real numbers'],
    ['10 ^ 400', 'The result is too large.'],
    ['170! * 170!', 'The result is too large.'],
    ['exp(1000)', 'The result is too large.'],
    ['ln(0)', 'The result is too large.'],
    ['foo', '\u{201c}foo\u{201d} is not a name this calculator knows.'],
    ['2 + y', '\u{201c}y\u{201d} is not a name this calculator knows.'],
    ['sin 3', 'sin is a function: write sin(\u{2026}).'],
    ['max', 'max is a function: write max(\u{2026}).'],
    ['pi = 3', '\u{201c}pi\u{201d} has a meaning already and cannot be set.'],
    ['sqrt = 3', '\u{201c}sqrt\u{201d} has a meaning already'],
    ['sin = 3', '\u{201c}sin\u{201d} has a meaning already'],
    ['of = 3', '\u{201c}of\u{201d} has a meaning already'],
    ['mod = 3', '\u{201c}mod\u{201d} has a meaning already'],
    ['max()', 'max() takes 1 or more numbers.'],
    ['gcd(4)', 'gcd() takes 2 or more numbers.'],
    ['sqrt()', 'sqrt() takes 1 number.'],
    ['sqrt(1, 2)', 'sqrt() takes 1 number.'],
    ['pow(2)', 'pow() takes 2 numbers.'],
    ['log(1, 2, 3)', 'log() takes 1 or 2 numbers.'],
    ['sin(1, 2)', 'sin() takes one number.'],
    ['sin()', 'sin() takes one number.'],
    ['(-1)!', 'A factorial needs whole numbers from 0 up.'],
    ['2.5!', 'A factorial needs whole numbers from 0 up.'],
    ['171!', 'above 170 is too large'],
    ['gcd(1.5, 2)', 'gcd needs whole numbers from 0 up.'],
    ['lcm(2, 0.5)', 'lcm needs whole numbers from 0 up.'],
    ['ncr(2, -1)', 'ncr needs whole numbers from 0 up.'],
    ['ncr(2.5, 1)', 'ncr needs whole numbers from 0 up.'],
    ['3 $ 4', '\u{201c}$\u{201d} is not something this calculator knows.'],
    ['2 + \u{1f44d}\u{1f3fd}', '\u{201c}\u{1f44d}\u{201d} is not something this calculator knows.'],
    ['alert("x")', 'is not something this calculator knows'],
    ['x'.repeat(1001), 'A line can be 1000 characters long at most.'],
    [`${'('.repeat(61)}1${')'.repeat(61)}`, 'Too many brackets and signs inside each other.'],
    [`${'-'.repeat(61)}1`, 'Too many brackets'],
    [`${'+'.repeat(61)}1`, 'Too many brackets'],
    [`${'2^'.repeat(61)}2`, 'Too many brackets'],
    [`${'\u{221a}'.repeat(61)}4`, 'Too many brackets'],
    [`${'abs('.repeat(61)}1${')'.repeat(61)}`, 'Too many brackets'],
  ])('refuses "%s"', (line, message) => {
    expect(() => value(line)).toThrow(ToolError)
    expect(() => value(line)).toThrow(message)
  })

  it('allows sixty levels', () => {
    expect(value(`${'('.repeat(60)}1${')'.repeat(60)}`)).toBe(1)
  })
})

describe('formatValue', () => {
  it.each([
    [4, '4'],
    [0.1 + 0.2, '0.3'],
    [1 / 3, '0.333333333333'],
    [-0, '0'],
    [-1e-20 * 0, '0'],
    [1234567.891, '1234567.891'],
    [2 ** 53, '9007199254740992'],
    [2 ** 60, '1.15292150461e+18'],
    [1e21, '1e+21'],
    [1e-7, '1e-7'],
    [-2.5, '-2.5'],
    [123456789012345.67, '123456789012000'],
  ])('writes %d as %s', (number, text) => {
    expect(formatValue(number)).toBe(text)
  })

  it('puts commas between thousands on request', () => {
    expect(formatValue(1234567.891, { separators: true })).toBe('1,234,567.891')
    expect(formatValue(-1000, { separators: true })).toBe('-1,000')
    expect(formatValue(999, { separators: true })).toBe('999')
    expect(formatValue(1e-7, { separators: true })).toBe('1e-7')
    expect(formatValue(1e21, { separators: true })).toBe('1e+21')
  })
})

describe('evaluateLines', () => {
  it('answers each line, keeping empty lines and comments', () => {
    expect(evaluateLines('2 + 2\n\n# a note\n// another\n 3 * 3 ')).toEqual([
      '2 + 2 = 4',
      '',
      '# a note',
      '// another',
      '3 * 3 = 9',
    ])
  })

  it('shares names between lines, with ans as the last result', () => {
    expect(evaluateLines('price = 80\ntax = price * 25%\nprice + tax\nans / 2\r\nans + 1')).toEqual(
      ['price = 80', 'tax = price * 25% = 20', 'price + tax = 100', 'ans / 2 = 50', 'ans + 1 = 51'],
    )
  })

  it('follows the options', () => {
    expect(evaluateLines('sin(90)\n10^6\nx = 2000', { degrees: true, bare: true })).toEqual([
      '1',
      '1000000',
      '2000',
    ])
    expect(evaluateLines('10^6\nx = 2000', { separators: true })).toEqual([
      '10^6 = 1,000,000',
      'x = 2000',
    ])
  })

  it('names the line of a mistake when there are several', () => {
    expect(() => evaluateLines('1 + 1\n2 +')).toThrow('Line 2: The line stops')
    expect(() => evaluateLines('2 +')).toThrow(/^The line stops/)
    expect(() => evaluateLines('ans')).toThrow('\u{201c}ans\u{201d} is not a name')
  })
})
