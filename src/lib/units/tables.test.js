import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { unitConverter } from './convert.js'
import {
  ANGLE,
  DATA_SIZE,
  ENERGY,
  FREQUENCY,
  FUEL_ECONOMY,
  LENGTH,
  POWER,
  PRESSURE,
  TEMPERATURE,
  WEIGHT,
  aboveAbsoluteZero,
  aboveZero,
} from './tables.js'

const TABLES = {
  ANGLE,
  DATA_SIZE,
  ENERGY,
  FREQUENCY,
  FUEL_ECONOMY,
  LENGTH,
  POWER,
  PRESSURE,
  TEMPERATURE,
  WEIGHT,
}
const convert = (table, value, from, to) =>
  unitConverter(table).calculate({ value, unit: from })[to]

describe('the unit tables', () => {
  it.each(Object.entries(TABLES))('%s has units with distinct ids', (name, table) => {
    expect(new Set(table.map((unit) => unit.id)).size).toBe(table.length)
    for (const unit of table) {
      expect(unit.label, unit.id).toBeTypeOf('string')
      expect(unit.symbol, unit.id).toBeTypeOf('string')
      expect(unit.size ?? unit.toBase, unit.id).toBeDefined()
    }
  })

  it.each(Object.entries(TABLES))('%s gives a value back from every unit', (name, table) => {
    for (const from of table) {
      for (const to of table) {
        const there = convert(table, 7, from.id, to.id)
        expect(convert(table, there, to.id, from.id), `${from.id} to ${to.id}`).toBeCloseTo(7, 9)
      }
    }
  })

  // Values anyone can look up.
  it.each([
    [LENGTH, 1, 'in', 'cm', 2.54],
    [LENGTH, 1, 'mi', 'ft', 5280],
    [LENGTH, 1, 'nmi', 'm', 1852],
    [LENGTH, 1, 'yd', 'in', 36],
    [WEIGHT, 1, 'lb', 'oz', 16],
    [WEIGHT, 1, 'st', 'lb', 14],
    [WEIGHT, 1, 'ton', 'lb', 2000],
    [WEIGHT, 1, 'longton', 'lb', 2240],
    [WEIGHT, 1, 'kg', 'lb', 2.20462262184878],
    [TEMPERATURE, 100, 'c', 'f', 212],
    [TEMPERATURE, 32, 'f', 'c', 0],
    [TEMPERATURE, -40, 'f', 'c', -40],
    [TEMPERATURE, 0, 'c', 'k', 273.15],
    [TEMPERATURE, 0, 'k', 'r', 0],
    [TEMPERATURE, 0, 'c', 'r', 491.67],
    [DATA_SIZE, 1, 'byte', 'bit', 8],
    [DATA_SIZE, 1, 'gib', 'mib', 1024],
    [DATA_SIZE, 1, 'gb', 'mb', 1000],
    [DATA_SIZE, 1, 'tib', 'byte', 1099511627776],
    [DATA_SIZE, 8, 'mbit', 'mb', 1],
    [PRESSURE, 1, 'atm', 'pa', 101325],
    [PRESSURE, 1, 'atm', 'mmhg', 760],
    [PRESSURE, 1, 'bar', 'psi', 14.5037737730209],
    [PRESSURE, 1, 'mbar', 'pa', 100],
    [ENERGY, 1, 'kwh', 'mj', 3.6],
    [ENERGY, 1, 'kcal', 'kj', 4.184],
    [ENERGY, 1, 'btu', 'j', 1055.05585262],
    [POWER, 1, 'hp', 'w', 745.69987158227],
    [POWER, 1, 'ps', 'w', 735.49875],
    [POWER, 1, 'tr', 'btuh', 12000],
    [POWER, 1, 'hp', 'ftlbs', 550],
    [ANGLE, 180, 'deg', 'rad', Math.PI],
    [ANGLE, 1, 'turn', 'grad', 400],
    [ANGLE, 1, 'deg', 'arcsec', 3600],
    [ANGLE, 1, 'rad', 'mrad', 1000],
    [FREQUENCY, 1, 'hz', 'rpm', 60],
    [FREQUENCY, 1, 'hz', 'rads', 2 * Math.PI],
    [FREQUENCY, 50, 'hz', 'ms', 20],
    [FREQUENCY, 1, 'us', 'mhz', 1],
    [FUEL_ECONOMY, 10, 'l100', 'kml', 10],
    [FUEL_ECONOMY, 235.214583333333, 'mpg', 'l100', 1],
    [FUEL_ECONOMY, 1, 'mpguk', 'mpg', 0.832674184628989],
    [FUEL_ECONOMY, 25, 'mpg', 'gal100', 4],
  ])('known value %#', (table, value, from, to, expected) => {
    expect(convert(table, value, from, to)).toBeCloseTo(expected, 8)
  })

  it('refuses temperatures below absolute zero, but not rounding at zero', () => {
    expect(() => aboveAbsoluteZero(-0.001)).toThrow(ToolError)
    expect(() => aboveAbsoluteZero(-1e-9)).not.toThrow()
    expect(() => aboveAbsoluteZero(0)).not.toThrow()
  })

  it('refuses zero, negative and endless values where a unit is one over another', () => {
    for (const value of [0, -1, Infinity, NaN]) expect(() => aboveZero(value)).toThrow(ToolError)
    expect(() => aboveZero(0.001)).not.toThrow()
  })
})
