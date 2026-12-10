// Energy used at rest.
import {
  AGE_FIELD,
  HEIGHT_FIELDS,
  SEX_FIELD,
  SYSTEM_FIELD,
  WEIGHT_FIELDS,
  harrisBenedict,
  mifflin,
  readAge,
  readHeight,
  readWeight,
} from '#lib/health/body.js'

export const inputs = [SYSTEM_FIELD, SEX_FIELD, AGE_FIELD, ...WEIGHT_FIELDS, ...HEIGHT_FIELDS]

export const outputs = [
  { id: 'mifflin', label: 'BMR (Mifflin-St Jeor)', decimals: 0, suffix: ' kcal a day' },
  { id: 'harris', label: 'BMR (Harris-Benedict)', decimals: 0, suffix: ' kcal a day' },
  { id: 'hour', label: 'Each hour', decimals: 0, suffix: ' kcal' },
  { id: 'kj', label: 'In kilojoules', decimals: 0, suffix: ' kJ a day' },
]

export function calculate(values) {
  const body = {
    sex: values.sex,
    age: readAge(values),
    kg: readWeight(values),
    cm: readHeight(values),
  }
  const rest = mifflin(body)
  return { mifflin: rest, harris: harrisBenedict(body), hour: rest / 24, kj: rest * 4.184 }
}

export const examples = [
  {
    values: { system: 'metric', sex: 'female', age: 30, kg: 60, cm: 165 },
    results: { mifflin: 1320.25, harris: 1383.683, hour: 55.010416666666664, kj: 5523.926 },
  },
  {
    values: { system: 'metric', sex: 'male', age: 30, kg: 80, cm: 180 },
    results: { mifflin: 1780, harris: 1853.632, hour: 74.16666666666667, kj: 7447.52 },
  },
  {
    values: { system: 'us', sex: 'male', age: 45, lb: 190, ft: 5, inches: 11 },
    results: {
      mifflin: 1768.950503,
      harris: 1852.9362863691001,
      hour: 73.70627095833333,
      kj: 7401.2889045520005,
    },
  },
  {
    values: { system: 'us', sex: 'female', age: 62, lb: 140, ft: 5, inches: 3 },
    results: {
      mifflin: 1164.1543180000003,
      harris: 1262.0865703546,
      hour: 48.50642991666668,
      kj: 4870.821666512002,
    },
  },
]

export const invalid = [
  { values: { age: 5 } },
  { values: { age: 150 } },
  { values: { kg: 0 } },
  { values: { cm: -170 } },
]
