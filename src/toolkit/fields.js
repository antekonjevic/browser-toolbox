// Shared by the tool UIs: option and input definitions, their starting values,
// and reading what the user typed into a number field.

import { COMMA_RULE, commasFit } from '#lib/math/grouping.js'

export const FIELD_TYPES = [
  'switch',
  'select',
  'segmented',
  'number',
  'text',
  'textarea',
  'datetime',
  'date',
  // Only in forms (FormTool):
  'color',
  'chips',
  // A list of rows, drawn by a component the tool brings itself:
  'items',
  // A text that is hidden as it is typed, drawn by PasswordField, which the form brings:
  'password',
]

/**
 * Reads a number the way people type it: "1,234.5", " -2 ", "1e3". Returns
 * `{ value }`, `{ value: null }` when empty, or `{ error }` with a message.
 * A comma that is not between thousands ("12,50") is an error, not a guess.
 */
export function parseNumber(text, { min, max, integer = false } = {}) {
  if (!commasFit(String(text))) return { error: COMMA_RULE }
  const clean = String(text)
    .trim()
    .replace(/[,_\s]/g, '')
  if (clean === '') return { value: null }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(clean)) return { error: 'Enter a number.' }
  const value = Number(clean)
  if (integer && !Number.isInteger(value)) return { error: 'Enter a whole number.' }
  if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
    if (min !== undefined && max !== undefined) {
      return { error: `Enter a number from ${min} to ${max}.` }
    }
    return { error: min !== undefined ? `Enter ${min} or more.` : `Enter ${max} or less.` }
  }
  return { value }
}

/** The starting form state: what each field shows (number fields hold text). */
export function initialFieldState(fields, values = {}) {
  return Object.fromEntries(
    fields.map((field) => {
      const value = field.id in values ? values[field.id] : field.default
      return [field.id, field.type === 'number' ? String(value ?? '') : value]
    }),
  )
}

/**
 * Turns form state into the values a tool function receives. Number fields
 * are parsed; `errors` maps field ids to messages, and `empty` lists number
 * fields with nothing typed in.
 */
export function readFields(fields, state) {
  const values = {}
  const errors = {}
  const empty = []
  for (const field of fields) {
    const raw = state[field.id]
    if (field.type !== 'number') {
      values[field.id] = raw
      continue
    }
    const { value, error } = parseNumber(raw, field)
    if (error) errors[field.id] = error
    else if (value === null) empty.push(field.id)
    else values[field.id] = value
  }
  return { values, errors, empty }
}

/** Default values for every field, as the tool function receives them. */
export function defaultValues(fields) {
  return Object.fromEntries(fields.map((field) => [field.id, field.default]))
}
