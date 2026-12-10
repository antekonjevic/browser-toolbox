import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  ACTIVITY_FIELD,
  AGE_FIELD,
  HEIGHT_FIELDS,
  SEX_FIELD,
  SYSTEM_FIELD,
  WEIGHT_FIELDS,
  bmi,
  bmiClass,
  harrisBenedict,
  healthyWeights,
  idealWeight,
  mifflin,
  readAge,
  readHeight,
  readWeight,
  writeWeight,
} from './body.js'

describe('the fields', () => {
  it('shows each system its own weight and height', () => {
    const shown = (system) =>
      [...WEIGHT_FIELDS, ...HEIGHT_FIELDS]
        .filter((field) => field.show({ system }))
        .map((field) => field.id)
    expect(shown('metric')).toEqual(['kg', 'cm'])
    expect(shown('us')).toEqual(['lb', 'ft', 'inches'])
  })

  it('starts in metric, with a choice of sex, age and activity', () => {
    expect(SYSTEM_FIELD.default).toBe('metric')
    expect(SEX_FIELD.data.map((item) => item.value)).toEqual(['female', 'male'])
    expect(AGE_FIELD.default).toBe(30)
    expect(ACTIVITY_FIELD.data.map((item) => Number(item.value))).toEqual([
      1.2, 1.375, 1.55, 1.725, 1.9,
    ])
  })
})

describe('readWeight', () => {
  it('reads kilograms or pounds', () => {
    expect(readWeight({ system: 'metric', kg: 70, lb: 999 })).toBe(70)
    expect(readWeight({ system: 'us', kg: 999, lb: 154 })).toBeCloseTo(69.853, 3)
  })

  it.each([
    [{ system: 'metric', kg: 0 }, 'above 0'],
    [{ system: 'us', lb: -5 }, 'above 0'],
    [{ system: 'metric', kg: 1001 }, 'of a person'],
  ])('refuses %o', (values, message) => {
    expect(() => readWeight(values)).toThrow(ToolError)
    expect(() => readWeight(values)).toThrow(message)
  })
})

describe('readHeight', () => {
  it('reads centimeters, or feet and inches', () => {
    expect(readHeight({ system: 'metric', cm: 170, ft: 9, inches: 9 })).toBe(170)
    expect(readHeight({ system: 'us', cm: 999, ft: 5, inches: 7 })).toBeCloseTo(170.18, 6)
    expect(readHeight({ system: 'us', ft: 0, inches: 67 })).toBeCloseTo(170.18, 6)
  })

  it.each([
    [{ system: 'metric', cm: 0 }, 'above 0'],
    [{ system: 'us', ft: 0, inches: 0 }, 'above 0'],
    [{ system: 'us', ft: 6, inches: -1 }, 'cannot be negative'],
    [{ system: 'us', ft: -1, inches: 20 }, 'cannot be negative'],
    [{ system: 'metric', cm: 301 }, 'of a person'],
  ])('refuses %o', (values, message) => {
    expect(() => readHeight(values)).toThrow(ToolError)
    expect(() => readHeight(values)).toThrow(message)
  })
})

describe('readAge', () => {
  it('passes the ages the formulas are for', () => {
    expect(readAge({ age: 15 })).toBe(15)
    expect(readAge({ age: 120 })).toBe(120)
  })

  it.each([0, 14, 121])('refuses %d', (age) => {
    expect(() => readAge({ age })).toThrow(ToolError)
  })
})

describe('writeWeight', () => {
  it('writes one decimal in the chosen system', () => {
    expect(writeWeight(70, 'metric')).toBe('70.0 kg')
    expect(writeWeight(70.46, 'metric')).toBe('70.5 kg')
    expect(writeWeight(70, 'us')).toBe('154.3 lb')
  })
})

describe('body mass index', () => {
  it('is weight over height squared', () => {
    expect(bmi(70, 170)).toBeCloseTo(24.2215, 4)
    expect(bmi(100, 200)).toBe(25)
  })

  it.each([
    [16, 'Underweight'],
    [18.49, 'Underweight'],
    [18.5, 'Normal weight'],
    [24.99, 'Normal weight'],
    [25, 'Overweight'],
    [30, 'Obesity class I'],
    [35, 'Obesity class II'],
    [40, 'Obesity class III'],
    [70, 'Obesity class III'],
  ])('%d is %s', (value, name) => {
    expect(bmiClass(value)).toBe(name)
  })

  it('gives the weights at both ends of the normal class', () => {
    const [low, high] = healthyWeights(170)
    expect(low).toBeCloseTo(53.465, 3)
    expect(high).toBeCloseTo(72.25, 3)
  })
})

describe('energy at rest', () => {
  const man = { sex: 'male', kg: 80, cm: 180, age: 30 }
  const woman = { sex: 'female', kg: 60, cm: 165, age: 30 }

  it('follows Mifflin and St Jeor', () => {
    expect(mifflin(man)).toBe(1780)
    expect(mifflin(woman)).toBe(1320.25)
  })

  it('follows the revised Harris-Benedict equation', () => {
    expect(harrisBenedict(man)).toBeCloseTo(1853.632, 3)
    expect(harrisBenedict(woman)).toBeCloseTo(1383.683, 3)
  })
})

describe('idealWeight', () => {
  it('gives the base weight at five feet', () => {
    expect(idealWeight('devine', 'male', 152.4)).toBeCloseTo(50, 9)
    expect(idealWeight('devine', 'female', 152.4)).toBeCloseTo(45.5, 9)
    expect(idealWeight('robinson', 'male', 152.4)).toBeCloseTo(52, 9)
    expect(idealWeight('miller', 'female', 152.4)).toBeCloseTo(53.1, 9)
    expect(idealWeight('hamwi', 'male', 152.4)).toBeCloseTo(48, 9)
  })

  it('adds a fixed weight for every inch above', () => {
    // 5 ft 10 in.
    expect(idealWeight('devine', 'male', 177.8)).toBeCloseTo(73, 9)
    expect(idealWeight('robinson', 'female', 177.8)).toBeCloseTo(66, 9)
    expect(idealWeight('miller', 'male', 177.8)).toBeCloseTo(70.3, 9)
    expect(idealWeight('hamwi', 'female', 177.8)).toBeCloseTo(67.5, 9)
  })
})
