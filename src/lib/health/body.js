// A person's weight and height in either system of units, and the formulas
// that estimate energy use and weight from them.
import { ToolError } from '#toolkit/tool-error.js'

export const KG_PER_POUND = 0.45359237
export const CM_PER_INCH = 2.54

const metric = (values) => values.system === 'metric'
const us = (values) => values.system === 'us'

export const SYSTEM_FIELD = {
  id: 'system',
  type: 'segmented',
  label: 'Units',
  data: [
    { value: 'metric', label: 'Metric' },
    { value: 'us', label: 'US' },
  ],
  default: 'metric',
}

export const SEX_FIELD = {
  id: 'sex',
  type: 'segmented',
  label: 'Sex',
  data: [
    { value: 'female', label: 'Female' },
    { value: 'male', label: 'Male' },
  ],
  default: 'female',
}

export const AGE_FIELD = { id: 'age', type: 'number', label: 'Age', default: 30, suffix: ' years' }

// Each system has its own fields, and only the fields of the chosen one are shown.
export const WEIGHT_FIELDS = [
  { id: 'kg', type: 'number', label: 'Weight', default: 70, suffix: ' kg', show: metric },
  { id: 'lb', type: 'number', label: 'Weight in pounds', default: 154, suffix: ' lb', show: us },
]

export const HEIGHT_FIELDS = [
  { id: 'cm', type: 'number', label: 'Height', default: 170, suffix: ' cm', show: metric },
  { id: 'ft', type: 'number', label: 'Height in feet', default: 5, suffix: ' ft', show: us },
  { id: 'inches', type: 'number', label: 'and inches', default: 7, suffix: ' in', show: us },
]

/** The weight in kilograms, from the fields of the chosen system. */
export function readWeight({ system, kg, lb }) {
  const weight = system === 'metric' ? kg : lb * KG_PER_POUND
  if (!(weight > 0)) throw new ToolError('Enter a weight above 0.')
  if (weight > 1000) throw new ToolError('Enter a weight of a person.')
  return weight
}

/** The height in centimeters, from the fields of the chosen system. */
export function readHeight({ system, cm, ft, inches }) {
  if (system === 'us' && (ft < 0 || inches < 0)) {
    throw new ToolError('Feet and inches cannot be negative.')
  }
  const height = system === 'metric' ? cm : (ft * 12 + inches) * CM_PER_INCH
  if (!(height > 0)) throw new ToolError('Enter a height above 0.')
  if (height > 300) throw new ToolError('Enter a height of a person.')
  return height
}

/** An age in years that the formulas were made for. */
export function readAge({ age }) {
  if (!(age >= 15 && age <= 120)) {
    throw new ToolError('Enter an age from 15 to 120: the formulas are for adults.')
  }
  return age
}

/** "70.5 kg" or "155.4 lb", in the system the person chose. */
export function writeWeight(kg, system) {
  const value = system === 'metric' ? kg : kg / KG_PER_POUND
  return `${(Math.round(value * 10) / 10).toFixed(1)} ${system === 'metric' ? 'kg' : 'lb'}`
}

/** Body mass index: kilograms per square meter. */
export const bmi = (kg, cm) => kg / (cm / 100) ** 2

// The World Health Organization's classes for adults, by their upper limits.
const BMI_CLASSES = [
  [18.5, 'Underweight'],
  [25, 'Normal weight'],
  [30, 'Overweight'],
  [35, 'Obesity class I'],
  [40, 'Obesity class II'],
  [Infinity, 'Obesity class III'],
]

export const bmiClass = (value) => BMI_CLASSES.find(([limit]) => value < limit)[1]

/** The weights in kilograms at which a height has a BMI of 18.5 and of 25. */
export const healthyWeights = (cm) => [18.5, 25].map((value) => value * (cm / 100) ** 2)

/**
 * Energy used at rest in kilocalories a day, by the equation of Mifflin and
 * St Jeor (1990).
 */
export function mifflin({ sex, kg, cm, age }) {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161)
}

/** The same by the Harris-Benedict equation as revised by Roza and Shizgal (1984). */
export function harrisBenedict({ sex, kg, cm, age }) {
  return sex === 'male'
    ? 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age
    : 447.593 + 9.247 * kg + 3.098 * cm - 4.33 * age
}

// What a day's movement multiplies the energy used at rest by.
export const ACTIVITY_FIELD = {
  id: 'activity',
  type: 'select',
  label: 'Activity',
  data: [
    { value: '1.2', label: 'Little or no exercise' },
    { value: '1.375', label: 'Light: exercise 1 to 3 days a week' },
    { value: '1.55', label: 'Moderate: exercise 3 to 5 days a week' },
    { value: '1.725', label: 'Active: exercise 6 or 7 days a week' },
    { value: '1.9', label: 'Very active: hard exercise and a physical job' },
  ],
  default: '1.55',
}

// Ideal weight in kilograms at five feet, and for every inch above it.
const IDEAL = {
  devine: { male: [50, 2.3], female: [45.5, 2.3] },
  robinson: { male: [52, 1.9], female: [49, 1.7] },
  miller: { male: [56.2, 1.41], female: [53.1, 1.36] },
  hamwi: { male: [48, 2.7], female: [45.5, 2.2] },
}

/** Ideal weight in kilograms by one of the four formulas named above. */
export function idealWeight(formula, sex, cm) {
  const [base, perInch] = IDEAL[formula][sex]
  return base + perInch * (cm / CM_PER_INCH - 60)
}
