// The fuel a trip takes and what it costs.
import { unitConverter } from '#lib/units/convert.js'
import { FUEL_ECONOMY, aboveZero } from '#lib/units/tables.js'
import { MONEY, toCents, wholeCount } from '#lib/money/money.js'

const KM_PER_MILE = 1.609344
// Liters in what the price is for.
const PRICED = { liter: 1, gallon: 3.785411784, ukgallon: 4.54609 }
const economy = unitConverter(FUEL_ECONOMY)

export const inputs = [
  { id: 'distance', type: 'number', label: 'Distance', default: 500, min: 0 },
  {
    id: 'unit',
    type: 'segmented',
    label: 'Distance in',
    data: [
      { value: 'km', label: 'Kilometers' },
      { value: 'mi', label: 'Miles' },
    ],
    default: 'km',
  },
  { id: 'use', type: 'number', label: 'Fuel economy', default: 7 },
  {
    id: 'useUnit',
    type: 'select',
    label: 'Fuel economy in',
    data: [
      { value: 'l100', label: 'Liters per 100 km' },
      { value: 'kml', label: 'Kilometers per liter' },
      { value: 'mpg', label: 'Miles per gallon (US)' },
      { value: 'mpguk', label: 'Miles per gallon (UK)' },
    ],
    default: 'l100',
  },
  { id: 'price', type: 'number', label: 'Fuel price', default: 1.8, min: 0 },
  {
    id: 'priceUnit',
    type: 'select',
    label: 'Price for a',
    data: [
      { value: 'liter', label: 'Liter' },
      { value: 'gallon', label: 'US gallon' },
      { value: 'ukgallon', label: 'UK gallon' },
    ],
    default: 'liter',
  },
  { id: 'people', type: 'number', label: 'Shared between', default: 1, min: 1, integer: true },
]

export const outputs = [
  { id: 'cost', label: 'Fuel cost', ...MONEY },
  { id: 'each', label: 'Cost per person', ...MONEY },
  { id: 'liters', label: 'Fuel needed', decimals: 2, suffix: ' L' },
  { id: 'gallons', label: 'In US gallons', decimals: 2, suffix: ' gal' },
  { id: 'perKm', label: 'Cost per kilometer', decimals: 3 },
  { id: 'perMile', label: 'Cost per mile', decimals: 3 },
]

export function calculate({ distance, unit, use, useUnit, price, priceUnit, people }) {
  wholeCount(people, 'The number of people')
  aboveZero(use)
  const km = unit === 'km' ? distance : distance * KM_PER_MILE
  const liters = (km / 100) * economy.calculate({ value: use, unit: useUnit }).l100
  const cost = (liters * price) / PRICED[priceUnit]
  // A trip of no length costs nothing per kilometer, not "nothing divided by nothing".
  const perKm = km === 0 ? 0 : cost / km
  return {
    cost: toCents(cost),
    each: toCents(cost / people),
    liters,
    gallons: liters / PRICED.gallon,
    perKm,
    perMile: perKm * KM_PER_MILE,
  }
}

export const examples = [
  {
    values: { distance: 500, unit: 'km', use: 7, useUnit: 'l100', price: 1.8, priceUnit: 'liter' },
    results: {
      cost: 63,
      each: 63,
      liters: 35,
      gallons: 9.246021832535195,
      perKm: 0.126,
      perMile: 0.20277734400000003,
    },
  },
  {
    values: {
      distance: 300,
      unit: 'mi',
      use: 30,
      useUnit: 'mpg',
      price: 3.5,
      priceUnit: 'gallon',
      people: 2,
    },
    results: {
      cost: 35,
      each: 17.5,
      liters: 37.854117839999994,
      gallons: 9.999999999999998,
      perKm: 0.07249330576102227,
      perMile: 0.11666666666666663,
    },
  },
  {
    values: { distance: 120, unit: 'mi', use: 45, useUnit: 'mpguk', price: 1.45 },
    results: {
      cost: 17.58,
      each: 17.58,
      liters: 12.122906666666669,
      gallons: 3.202533134679614,
      perKm: 0.0910216350402538,
      perMile: 0.14648512222222224,
    },
  },
  {
    values: { distance: 0 },
    results: { cost: 0, each: 0, liters: 0, gallons: 0, perKm: 0, perMile: 0 },
  },
  {
    values: { distance: 250, use: 15, useUnit: 'kml', price: 6.2, priceUnit: 'ukgallon' },
    results: {
      cost: 22.73,
      each: 22.73,
      liters: 16.666666666666675,
      gallons: 4.402867539302476,
      perKm: 0.09092062263028966,
      perMile: 0.1463225585063209,
    },
  },
]

export const invalid = [{ values: { use: 0 } }, { values: { use: -4 } }, { values: { people: 0 } }]
