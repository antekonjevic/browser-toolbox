import { describe, expect, it } from 'vitest'
import { defaultValues, initialFieldState, parseNumber, readFields } from './fields.js'

describe('parseNumber', () => {
  it.each([
    ['42', 42],
    [' -2 ', -2],
    ['+3', 3],
    ['1,234.5', 1234.5],
    ['1 000', 1000],
    ['1_000', 1000],
    ['.5', 0.5],
    ['5.', 5],
    ['1e3', 1000],
    ['2.5E-2', 0.025],
  ])('reads %j as %d', (text, value) => {
    expect(parseNumber(text)).toEqual({ value })
  })

  it('treats empty text as no value', () => {
    expect(parseNumber('')).toEqual({ value: null })
    expect(parseNumber('   ')).toEqual({ value: null })
  })

  it.each(['abc', '1.2.3', '--1', '1e', '.', '0x10', 'Infinity'])('rejects %j', (text) => {
    expect(parseNumber(text)).toEqual({ error: 'Enter a number.' })
  })

  it.each(['12,50', '1,5', '1.234,56', '1 234,5'])('does not guess at the comma of %j', (text) => {
    expect(parseNumber(text).error).toMatch(/A comma can only separate thousands/)
  })

  it('takes commas between thousands, the Indian way too', () => {
    expect(parseNumber('1,234,567')).toEqual({ value: 1234567 })
    expect(parseNumber('12,34,567.5')).toEqual({ value: 1234567.5 })
  })

  it('checks whole numbers and limits', () => {
    expect(parseNumber('1.5', { integer: true })).toEqual({ error: 'Enter a whole number.' })
    expect(parseNumber('3', { integer: true })).toEqual({ value: 3 })
    expect(parseNumber('0', { min: 1, max: 9 })).toEqual({ error: 'Enter a number from 1 to 9.' })
    expect(parseNumber('10', { min: 1, max: 9 })).toEqual({ error: 'Enter a number from 1 to 9.' })
    expect(parseNumber('0', { min: 1 })).toEqual({ error: 'Enter 1 or more.' })
    expect(parseNumber('10', { max: 9 })).toEqual({ error: 'Enter 9 or less.' })
    expect(parseNumber('9', { min: 1, max: 9 })).toEqual({ value: 9 })
  })
})

const fields = [
  { id: 'size', type: 'number', label: 'Size', default: 16, min: 1 },
  { id: 'safe', type: 'switch', label: 'Safe', default: false },
  { id: 'count', type: 'number', label: 'Count' },
]

describe('form state', () => {
  it('starts from the defaults, or from given values', () => {
    expect(initialFieldState(fields)).toEqual({ size: '16', safe: false, count: '' })
    expect(initialFieldState(fields, { size: 2, safe: true })).toEqual({
      size: '2',
      safe: true,
      count: '',
    })
  })

  it('reads values, errors and empty number fields', () => {
    expect(readFields(fields, { size: '1,024', safe: true, count: '' })).toEqual({
      values: { size: 1024, safe: true },
      errors: {},
      empty: ['count'],
    })
    expect(readFields(fields, { size: '0', safe: false, count: 'x' })).toEqual({
      values: { safe: false },
      errors: { size: 'Enter 1 or more.', count: 'Enter a number.' },
      empty: [],
    })
  })

  it('lists the default values', () => {
    expect(defaultValues(fields)).toEqual({ size: 16, safe: false, count: undefined })
  })
})
