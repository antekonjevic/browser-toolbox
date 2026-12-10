// Calories used in a day, with movement counted in.
import {
  ACTIVITY_FIELD,
  AGE_FIELD,
  HEIGHT_FIELDS,
  SEX_FIELD,
  SYSTEM_FIELD,
  WEIGHT_FIELDS,
  mifflin,
  readAge,
  readHeight,
  readWeight,
} from '#lib/health/body.js'

export const inputs = [
  SYSTEM_FIELD,
  SEX_FIELD,
  AGE_FIELD,
  ...WEIGHT_FIELDS,
  ...HEIGHT_FIELDS,
  ACTIVITY_FIELD,
]

export const outputs = [
  { id: 'tdee', label: 'To stay the same weight', decimals: 0, suffix: ' kcal a day' },
  { id: 'bmr', label: 'Used at rest (BMR, Mifflin-St Jeor)', decimals: 0, suffix: ' kcal a day' },
  { id: 'lose', label: 'To lose 0.5 kg (1 lb) a week', decimals: 0, suffix: ' kcal a day' },
  { id: 'gain', label: 'To gain 0.5 kg (1 lb) a week', decimals: 0, suffix: ' kcal a day' },
]

// A pound of body fat is counted as 3,500 kcal, which is 500 a day for a week.
const STEP = 500

export function calculate(values) {
  const bmr = mifflin({
    sex: values.sex,
    age: readAge(values),
    kg: readWeight(values),
    cm: readHeight(values),
  })
  const tdee = bmr * Number(values.activity)
  return { tdee, bmr, lose: tdee - STEP, gain: tdee + STEP }
}

export const examples = [
  {
    values: { system: 'metric', sex: 'female', age: 30, kg: 60, cm: 165, activity: '1.55' },
    results: { tdee: 2046.3875, bmr: 1320.25, lose: 1546.3875, gain: 2546.3875 },
  },
  {
    values: { system: 'metric', sex: 'male', age: 30, kg: 80, cm: 180, activity: '1.2' },
    results: { tdee: 2136, bmr: 1780, lose: 1636, gain: 2636 },
  },
  {
    values: { system: 'us', sex: 'male', age: 25, lb: 175, ft: 6, inches: 0, activity: '1.725' },
    results: {
      tdee: 3133.9569669375005,
      bmr: 1816.7866475,
      lose: 2633.9569669375005,
      gain: 3633.9569669375005,
    },
  },
  {
    values: { system: 'us', sex: 'female', age: 55, lb: 150, ft: 5, inches: 5, activity: '1.375' },
    results: { tdee: 1754.862388125, bmr: 1276.263555, lose: 1254.862388125, gain: 2254.862388125 },
  },
]

export const invalid = [{ values: { age: 3 } }, { values: { kg: 0 } }, { values: { cm: 0 } }]
