import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { tidy, unitConverter } from './convert.js'

const UNITS = [
  { id: 'm', label: 'Meters', symbol: 'm', size: 1 },
  { id: 'in', label: 'Inches', symbol: 'in', size: 0.0254 },
  {
    id: 'pace',
    label: 'Per meter',
    symbol: '/m',
    toBase: (value) => 1 / value,
    fromBase: (base) => 1 / base,
  },
]

describe('tidy', () => {
  it('drops the noise of binary arithmetic', () => {
    expect(tidy(63360.00000000001)).toBe(63360)
    expect(tidy(0.1 + 0.2)).toBe(0.3)
    expect(tidy(1 / 3)).toBe(0.333333333333333)
  })

  it('leaves whole numbers alone, however large', () => {
    expect(tidy(2 ** 53)).toBe(2 ** 53)
    expect(tidy(1e21)).toBe(1e21)
  })
})

describe('unitConverter', () => {
  it('makes a value field, a unit list and an output for each unit', () => {
    const { inputs, outputs } = unitConverter(UNITS)
    expect(inputs[0]).toMatchObject({ id: 'value', type: 'number', default: 1 })
    expect(inputs[1]).toMatchObject({ id: 'unit', type: 'select', default: 'm' })
    expect(inputs[1].data[1]).toEqual({ value: 'in', label: 'Inches (in)' })
    expect(outputs[1]).toEqual({ id: 'in', label: 'Inches', significant: 10, suffix: ' in' })
  })

  it('starts with the value and unit it is given', () => {
    const { inputs, outputs } = unitConverter(UNITS, { value: 12, unit: 'in', significant: 15 })
    expect(inputs[0].default).toBe(12)
    expect(inputs[1].default).toBe('in')
    expect(outputs[0].significant).toBe(15)
  })

  it('gives the value in every unit', () => {
    const { calculate } = unitConverter(UNITS)
    expect(calculate({ value: 100, unit: 'in' })).toEqual({
      m: 2.54,
      in: 100,
      pace: 0.393700787401575,
    })
    expect(calculate({ value: 4, unit: 'pace' })).toEqual({
      m: 0.25,
      in: 9.84251968503937,
      pace: 4,
    })
  })

  it('refuses what the check refuses, and results that are not numbers', () => {
    const check = (base) => {
      if (base < 0) throw new ToolError('No.')
    }
    const { calculate } = unitConverter(UNITS, { check })
    expect(() => calculate({ value: -1, unit: 'm' })).toThrow('No.')
    expect(() => calculate({ value: 0, unit: 'm' })).toThrow(ToolError)
    expect(() => calculate({ value: 1e308, unit: 'in' })).not.toThrow()
    expect(() => calculate({ value: 1e308, unit: 'm' })).toThrow('too large')
  })
})
