// The weight the common formulas give for a height.
import {
  HEIGHT_FIELDS,
  SEX_FIELD,
  SYSTEM_FIELD,
  healthyWeights,
  idealWeight,
  readHeight,
  writeWeight,
} from '#lib/health/body.js'

export const inputs = [SYSTEM_FIELD, SEX_FIELD, ...HEIGHT_FIELDS]

export const outputs = [
  { id: 'devine', label: 'Devine (1974)' },
  { id: 'robinson', label: 'Robinson (1983)' },
  { id: 'miller', label: 'Miller (1983)' },
  { id: 'hamwi', label: 'Hamwi (1964)' },
  { id: 'range', label: 'Normal weight by BMI' },
]

export function calculate(values) {
  const cm = readHeight(values)
  const write = (kg) => writeWeight(kg, values.system)
  // Below five feet the formulas take weight off; they were never meant to reach zero.
  const formula = (name) => write(Math.max(0, idealWeight(name, values.sex, cm)))
  const [low, high] = healthyWeights(cm)
  return {
    devine: formula('devine'),
    robinson: formula('robinson'),
    miller: formula('miller'),
    hamwi: formula('hamwi'),
    range: `${write(low)} to ${write(high)}`,
  }
}

export const examples = [
  {
    values: { system: 'metric', sex: 'female', cm: 165 },
    results: {
      devine: '56.9 kg',
      robinson: '57.4 kg',
      miller: '59.8 kg',
      hamwi: '56.4 kg',
      range: '50.4 kg to 68.1 kg',
    },
  },
  {
    values: { system: 'metric', sex: 'male', cm: 180 },
    results: {
      devine: '75.0 kg',
      robinson: '72.6 kg',
      miller: '71.5 kg',
      hamwi: '77.3 kg',
      range: '59.9 kg to 81.0 kg',
    },
  },
  {
    values: { system: 'us', sex: 'male', ft: 5, inches: 10 },
    results: {
      devine: '160.9 lb',
      robinson: '156.5 lb',
      miller: '155.0 lb',
      hamwi: '165.3 lb',
      range: '128.9 lb to 174.2 lb',
    },
  },
  {
    values: { system: 'us', sex: 'female', ft: 5, inches: 0 },
    results: {
      devine: '100.3 lb',
      robinson: '108.0 lb',
      miller: '117.1 lb',
      hamwi: '100.3 lb',
      range: '94.7 lb to 128.0 lb',
    },
  },
  {
    values: { system: 'metric', sex: 'female', cm: 140 },
    results: {
      devine: '34.3 kg',
      robinson: '40.7 kg',
      miller: '46.5 kg',
      hamwi: '34.8 kg',
      range: '36.3 kg to 49.0 kg',
    },
  },
  {
    values: { system: 'metric', sex: 'male', cm: 50 },
    results: {
      devine: '0.0 kg',
      robinson: '0.0 kg',
      miller: '0.0 kg',
      hamwi: '0.0 kg',
      range: '4.6 kg to 6.3 kg',
    },
  },
]

export const invalid = [
  { values: { cm: 0 } },
  { values: { cm: 400 } },
  { values: { system: 'us', ft: -5 } },
]
