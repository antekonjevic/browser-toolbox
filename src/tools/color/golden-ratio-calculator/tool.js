// A length cut in two so that the whole is to the longer part as the longer
// part is to the shorter.
import { finite } from '#toolkit/format.js'

export const PHI = (1 + Math.sqrt(5)) / 2

export const inputs = [
  { id: 'value', type: 'number', label: 'Length', default: 1000, min: 0 },
  {
    id: 'known',
    type: 'select',
    label: 'The length is',
    data: [
      { value: 'whole', label: 'The whole' },
      { value: 'longer', label: 'The longer part' },
      { value: 'shorter', label: 'The shorter part' },
    ],
    default: 'whole',
  },
]

export const outputs = [
  { id: 'whole', label: 'Whole', decimals: 3 },
  { id: 'longer', label: 'Longer part', decimals: 3 },
  { id: 'shorter', label: 'Shorter part', decimals: 3 },
  { id: 'larger', label: 'Next size up', decimals: 3 },
  { id: 'smaller', label: 'Next size down', decimals: 3 },
]

// What to multiply the length by to get the longer part.
const TO_LONGER = { whole: 1 / PHI, longer: 1, shorter: PHI }

export function calculate({ value, known }) {
  const longer = finite(value * TO_LONGER[known])
  return {
    whole: finite(longer * PHI),
    longer,
    shorter: longer / PHI,
    larger: finite(value * PHI),
    smaller: value / PHI,
  }
}

export const examples = [
  {
    values: { value: 1000, known: 'whole' },
    results: {
      whole: 1000,
      longer: 618.0339887498948,
      shorter: 381.9660112501051,
      larger: 1618.033988749895,
      smaller: 618.0339887498948,
    },
  },
  {
    values: { value: 16, known: 'shorter' },
    results: {
      whole: 41.88854381999832,
      longer: 25.88854381999832,
      shorter: 16,
      larger: 25.88854381999832,
      smaller: 9.88854381999832,
    },
  },
  {
    values: { value: 100, known: 'longer' },
    results: {
      whole: 161.80339887498948,
      longer: 100,
      shorter: 61.80339887498948,
      larger: 161.80339887498948,
      smaller: 61.80339887498948,
    },
  },
]
