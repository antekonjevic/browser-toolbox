// Kitchen measures: spoons, cups and milliliters, and what they weigh.
import { tidy } from '#lib/units/convert.js'
import { ToolError } from '#toolkit/tool-error.js'

// Milliliters in the US kitchen measures and the metric ones.
const VOLUMES = [
  { id: 'tsp', label: 'Teaspoons', symbol: 'tsp', size: 4.92892159375 },
  { id: 'tbsp', label: 'Tablespoons', symbol: 'tbsp', size: 14.78676478125 },
  { id: 'floz', label: 'Fluid ounces', symbol: 'fl oz', size: 29.5735295625 },
  { id: 'cup', label: 'Cups', symbol: 'cups', size: 236.5882365 },
  { id: 'ml', label: 'Milliliters', symbol: 'ml', size: 1 },
  { id: 'l', label: 'Liters', symbol: 'L', size: 1000 },
]
// Grams in the weights.
const WEIGHTS = [
  { id: 'g', label: 'Grams', symbol: 'g', size: 1 },
  { id: 'oz', label: 'Ounces', symbol: 'oz', size: 28.349523125 },
  { id: 'lb', label: 'Pounds', symbol: 'lb', size: 453.59237 },
]
const UNITS = [...VOLUMES, ...WEIGHTS]

// Grams in a US cup of each ingredient: typical values, as food tables give
// them. How an ingredient is packed and ground moves them by a tenth or more.
const INGREDIENTS = [
  ['water', 'Water', 237],
  ['milk', 'Milk', 244],
  ['flour', 'All-purpose flour', 125],
  ['sugar', 'Granulated sugar', 200],
  ['brown-sugar', 'Brown sugar, packed', 220],
  ['powdered-sugar', 'Powdered sugar', 120],
  ['butter', 'Butter', 227],
  ['oil', 'Vegetable oil', 218],
  ['honey', 'Honey', 339],
  ['rice', 'Rice, uncooked', 185],
  ['oats', 'Rolled oats', 81],
  ['salt', 'Table salt', 292],
  ['cocoa', 'Cocoa powder', 86],
]
const CUP = VOLUMES[3].size
const GRAMS_PER_ML = Object.fromEntries(INGREDIENTS.map(([id, , grams]) => [id, grams / CUP]))

export const inputs = [
  { id: 'amount', type: 'number', label: 'Amount', default: 1 },
  {
    id: 'unit',
    type: 'select',
    label: 'Measure',
    data: UNITS.map((unit) => ({ value: unit.id, label: `${unit.label} (${unit.symbol})` })),
    default: 'cup',
  },
  {
    id: 'ingredient',
    type: 'select',
    label: 'Ingredient',
    data: INGREDIENTS.map(([value, label]) => ({ value, label })),
    default: 'flour',
  },
]

export const outputs = UNITS.map((unit) => ({
  id: unit.id,
  label: unit.label,
  significant: 4,
  suffix: ` ${unit.symbol}`,
}))

export function calculate({ amount, unit, ingredient }) {
  if (amount < 0) throw new ToolError('Enter an amount of 0 or more.')
  const density = GRAMS_PER_ML[ingredient]
  const from = UNITS.find((one) => one.id === unit)
  // Everything goes through milliliters; a weight gets there by the ingredient.
  const ml = VOLUMES.includes(from) ? amount * from.size : (amount * from.size) / density
  return Object.fromEntries([
    ...VOLUMES.map((one) => [one.id, tidy(ml / one.size)]),
    ...WEIGHTS.map((one) => [one.id, tidy((ml * density) / one.size)]),
  ])
}

export const examples = [
  {
    values: { amount: 1, unit: 'cup', ingredient: 'flour' },
    results: {
      tsp: 48,
      tbsp: 16,
      floz: 8,
      cup: 1,
      ml: 236.5882365,
      l: 0.2365882365,
      g: 125,
      oz: 4.40924524369755,
      lb: 0.275577827731097,
    },
  },
  {
    values: { amount: 200, unit: 'g', ingredient: 'sugar' },
    results: {
      tsp: 48,
      tbsp: 16,
      floz: 8,
      cup: 1,
      ml: 236.5882365,
      l: 0.2365882365,
      g: 200,
      oz: 7.05479238991608,
      lb: 0.440924524369755,
    },
  },
  {
    values: { amount: 2, unit: 'tbsp', ingredient: 'butter' },
    results: {
      tsp: 6,
      tbsp: 2,
      floz: 1,
      cup: 0.125,
      ml: 29.5735295625,
      l: 0.0295735295625,
      g: 28.375,
      oz: 1.00089867031934,
      lb: 0.062556166894959,
    },
  },
  {
    values: { amount: 500, unit: 'ml', ingredient: 'milk' },
    results: {
      tsp: 101.442068105529,
      tbsp: 33.814022701843,
      floz: 16.9070113509215,
      cup: 2.11337641886519,
      ml: 500,
      l: 0.5,
      g: 515.663846203106,
      oz: 18.1895068897426,
      lb: 1.13684418060891,
    },
  },
  {
    values: { amount: 1, unit: 'lb', ingredient: 'honey' },
    results: {
      tsp: 64.2254683185841,
      tbsp: 21.408489439528,
      floz: 10.704244719764,
      cup: 1.3380305899705,
      ml: 316.562297664176,
      l: 0.316562297664176,
      g: 453.59237,
      oz: 16,
      lb: 1,
    },
  },
  {
    values: { amount: 0.5, unit: 'tsp', ingredient: 'salt' },
    results: {
      tsp: 0.5,
      tbsp: 0.166666666666667,
      floz: 0.0833333333333333,
      cup: 0.0104166666666667,
      ml: 2.464460796875,
      l: 0.002464460796875,
      g: 3.04166666666667,
      oz: 0.107291634263307,
      lb: 0.00670572714145669,
    },
  },
  {
    values: { amount: 8, unit: 'floz', ingredient: 'water' },
    results: {
      tsp: 48,
      tbsp: 16,
      floz: 8,
      cup: 1,
      ml: 236.5882365,
      l: 0.2365882365,
      g: 237,
      oz: 8.35992898205056,
      lb: 0.52249556137816,
    },
  },
]

export const invalid = [{ values: { amount: -1 } }]
