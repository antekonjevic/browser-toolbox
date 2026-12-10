import { describe, expect, it } from 'vitest'
import { finite, formatNumber, formatOutput, formatResult, formatSize } from './format.js'
import { ToolError } from './tool-error.js'

describe('formatNumber', () => {
  it('uses English separators and drops trailing zeros', () => {
    expect(formatNumber(1234567.5)).toBe('1,234,567.5')
    expect(formatNumber(2)).toBe('2')
    expect(formatNumber(1 / 3)).toBe('0.333333')
    expect(formatNumber(1 / 3, 2)).toBe('0.33')
  })

  it('shows -0 as 0', () => {
    expect(formatNumber(-0)).toBe('0')
    expect(formatNumber(-0.0000001)).toBe('0')
    expect(formatNumber(-1.5)).toBe('-1.5')
  })
})

describe('finite', () => {
  it('passes finite numbers through', () => {
    expect(finite(3)).toBe(3)
  })

  it.each([Infinity, -Infinity, NaN])('rejects %d', (value) => {
    expect(() => finite(value)).toThrow(ToolError)
  })
})

describe('formatOutput', () => {
  it('always shows the decimals of a fixed output', () => {
    expect(formatOutput({ decimals: 2, fixed: true }, 12.5)).toBe('12.50')
    expect(formatOutput({ decimals: 2, fixed: true }, 1234)).toBe('1,234.00')
    expect(formatOutput({ decimals: 2, fixed: true }, -0.001)).toBe('0.00')
  })

  it('counts significant digits, and leaves whole numbers whole', () => {
    expect(formatOutput({ significant: 6 }, 0.000621371192)).toBe('0.000621371')
    expect(formatOutput({ significant: 6 }, 1609.344)).toBe('1,609.34')
    expect(formatOutput({ significant: 6 }, 2.5400000000000005)).toBe('2.54')
    expect(formatOutput({ significant: 6 }, 1099511627776)).toBe('1,099,511,627,776')
    expect(formatOutput({ significant: 6 }, 2 ** 53)).toBe('9,007,199,254,740,992')
    expect(formatOutput({ significant: 6 }, 2 ** 60)).toBe('1,152,920,000,000,000,000')
    expect(formatOutput({ significant: 3 }, 1.2345e21)).toBe('1,230,000,000,000,000,000,000')
    expect(formatOutput({ significant: 6 }, -0)).toBe('0')
  })

  it('is formatNumber otherwise', () => {
    expect(formatOutput({ decimals: 1 }, 2.25)).toBe('2.3')
    expect(formatOutput({}, 1 / 3)).toBe('0.333333')
  })
})

describe('formatResult', () => {
  it('formats numbers with the output’s decimals and suffix', () => {
    expect(formatResult({ decimals: 2, suffix: '%' }, 12.3456)).toBe('12.35%')
    expect(formatResult({ suffix: ' kg' }, 1500)).toBe('1,500 kg')
    expect(formatResult({}, 2)).toBe('2')
  })

  it('shows text as it is, and a dash when there is no result', () => {
    expect(formatResult({}, 'n/a')).toBe('n/a')
    expect(formatResult({}, undefined)).toBe('—')
    expect(formatResult({}, null)).toBe('—')
  })
})

describe('formatSize', () => {
  it.each([
    [0, '0 bytes'],
    [1, '1 byte'],
    [1023, '1,023 bytes'],
    [1024, '1 KB'],
    [1536, '1.5 KB'],
    [5 * 1024 ** 2, '5 MB'],
    [1.25 * 1024 ** 3, '1.3 GB'],
    [2048 * 1024 ** 3, '2,048 GB'],
  ])('%d bytes → %s', (bytes, text) => {
    expect(formatSize(bytes)).toBe(text)
  })
})
