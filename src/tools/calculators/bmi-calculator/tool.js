// Body mass index from a weight and a height.
import {
  HEIGHT_FIELDS,
  SYSTEM_FIELD,
  WEIGHT_FIELDS,
  bmi,
  bmiClass,
  healthyWeights,
  readHeight,
  readWeight,
  writeWeight,
} from '#lib/health/body.js'

export const inputs = [SYSTEM_FIELD, ...WEIGHT_FIELDS, ...HEIGHT_FIELDS]

export const outputs = [
  { id: 'bmi', label: 'BMI', decimals: 1 },
  { id: 'category', label: 'Category' },
  { id: 'range', label: 'Normal weight for this height' },
  { id: 'change', label: 'To reach normal weight' },
]

export function calculate(values) {
  const kg = readWeight(values)
  const cm = readHeight(values)
  const [low, high] = healthyWeights(cm)
  const write = (weight) => writeWeight(weight, values.system)
  let change = 'Nothing: the weight is in the range'
  if (kg < low) change = `Gain ${write(low - kg)}`
  if (kg >= high) change = `Lose ${write(kg - high)}`
  const value = bmi(kg, cm)
  return {
    bmi: value,
    category: bmiClass(value),
    range: `${write(low)} to ${write(high)}`,
    change,
  }
}

export const examples = [
  {
    values: { system: 'metric', kg: 70, cm: 170 },
    results: {
      bmi: 24.221453287197235,
      category: 'Normal weight',
      range: '53.5 kg to 72.2 kg',
      change: 'Nothing: the weight is in the range',
    },
  },
  {
    values: { system: 'us', lb: 200, ft: 5, inches: 10 },
    results: {
      bmi: 28.696717536292212,
      category: 'Overweight',
      range: '128.9 lb to 174.2 lb',
      change: 'Lose 25.8 lb',
    },
  },
  {
    values: { system: 'metric', kg: 48, cm: 168 },
    results: {
      bmi: 17.006802721088437,
      category: 'Underweight',
      range: '52.2 kg to 70.6 kg',
      change: 'Gain 4.2 kg',
    },
  },
  {
    values: { system: 'metric', kg: 110, cm: 175 },
    results: {
      bmi: 35.91836734693877,
      category: 'Obesity class II',
      range: '56.7 kg to 76.6 kg',
      change: 'Lose 33.4 kg',
    },
  },
  {
    values: { system: 'us', lb: 130, ft: 5, inches: 4 },
    results: {
      bmi: 22.314220056906912,
      category: 'Normal weight',
      range: '107.8 lb to 145.6 lb',
      change: 'Nothing: the weight is in the range',
    },
  },
]

export const invalid = [
  { values: { kg: 0 } },
  { values: { cm: 0 } },
  { values: { system: 'us', ft: 0, inches: 0 } },
  { values: { system: 'us', inches: -2 } },
  { values: { cm: 1700 } },
  { values: { kg: 70000 } },
]
