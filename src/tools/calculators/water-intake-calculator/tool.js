// A rule of thumb for how much to drink in a day.
import { SYSTEM_FIELD, WEIGHT_FIELDS, readWeight } from '#lib/health/body.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  SYSTEM_FIELD,
  ...WEIGHT_FIELDS,
  { id: 'exercise', type: 'number', label: 'Exercise a day', default: 30, suffix: ' min' },
  { id: 'hot', type: 'switch', label: 'Hot weather', default: false },
]

export const outputs = [
  { id: 'liters', label: 'Water a day', decimals: 1, suffix: ' L' },
  { id: 'glasses', label: 'In glasses of 250 ml', decimals: 0 },
  { id: 'ounces', label: 'In US fluid ounces', decimals: 0, suffix: ' fl oz' },
  { id: 'cups', label: 'In US cups', decimals: 1 },
]

// 33 ml for each kilogram is the middle of the 30 to 35 ml that clinical
// guidelines give adults; half an hour of exercise adds about a glass and a
// half, and a hot day half a liter.
const ML_PER_KG = 33
const ML_PER_EXERCISE_MINUTE = 350 / 30
const ML_WHEN_HOT = 500

export function calculate(values) {
  const { exercise, hot } = values
  if (exercise < 0 || exercise > 1440) {
    throw new ToolError('Enter the minutes of exercise in a day, from 0 to 1,440.')
  }
  const ml =
    readWeight(values) * ML_PER_KG + exercise * ML_PER_EXERCISE_MINUTE + (hot ? ML_WHEN_HOT : 0)
  return {
    liters: ml / 1000,
    glasses: ml / 250,
    ounces: ml / 29.5735295625,
    cups: ml / 236.5882365,
  }
}

export const examples = [
  {
    values: { system: 'metric', kg: 70, exercise: 30, hot: false },
    results: { liters: 2.66, glasses: 10.64, ounces: 89.94530038690237, cups: 11.243162548362797 },
  },
  {
    values: { system: 'us', lb: 180, exercise: 60, hot: true },
    results: {
      liters: 3.8943386778000004,
      glasses: 15.577354711200002,
      ounces: 131.68325645979445,
      cups: 16.460407057474306,
    },
  },
  {
    values: { system: 'metric', kg: 55, exercise: 0 },
    results: { liters: 1.815, glasses: 7.26, ounces: 61.37245120384504, cups: 7.67155640048063 },
  },
  {
    values: { system: 'metric', kg: 90, exercise: 45, hot: true },
    results: {
      liters: 3.995,
      glasses: 15.98,
      ounces: 135.08702069386277,
      cups: 16.885877586732846,
    },
  },
]

export const invalid = [
  { values: { kg: 0 } },
  { values: { exercise: -10 } },
  { values: { exercise: 2000 } },
]
