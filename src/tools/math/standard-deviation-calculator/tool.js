// The standard deviation of a list of numbers, as a sample and as a population.
import { LIST_HINT, readNumbers } from '#lib/math/number-list.js'
import { mean, squares } from '#lib/math/statistics.js'

export const inputs = [
  {
    id: 'numbers',
    type: 'textarea',
    label: 'Numbers',
    default: '2 4 4 4 5 5 7 9',
    description: LIST_HINT,
  },
]

export const outputs = [
  { id: 'sample', label: 'Standard deviation of a sample (n \u{2212} 1)', significant: 10 },
  { id: 'population', label: 'Standard deviation of a population (n)', significant: 10 },
  { id: 'sampleVariance', label: 'Variance of a sample', significant: 10 },
  { id: 'populationVariance', label: 'Variance of a population', significant: 10 },
  { id: 'mean', label: 'Mean', significant: 10 },
  { id: 'count', label: 'Count (n)', decimals: 0 },
  { id: 'squares', label: 'Sum of squared distances from the mean', significant: 10 },
  { id: 'error', label: 'Standard error of the mean', significant: 10 },
  { id: 'relative', label: 'Sample deviation as a share of the mean' },
]

const TOO_FEW = 'Needs two numbers or more'

export function calculate({ numbers: text }) {
  const numbers = readNumbers(text)
  const count = numbers.length
  const middle = mean(numbers)
  const sum = squares(numbers)
  const sample = count > 1 ? Math.sqrt(sum / (count - 1)) : null
  return {
    sample: sample ?? TOO_FEW,
    population: Math.sqrt(sum / count),
    sampleVariance: sample === null ? TOO_FEW : sum / (count - 1),
    populationVariance: sum / count,
    mean: middle,
    count,
    squares: sum,
    error: sample === null ? TOO_FEW : sample / Math.sqrt(count),
    relative:
      sample === null
        ? TOO_FEW
        : middle === 0
          ? 'Not defined: the mean is 0'
          : `${Number(((sample / Math.abs(middle)) * 100).toPrecision(6))}%`,
  }
}

export const examples = [
  {
    values: { numbers: '2 4 4 4 5 5 7 9' },
    results: {
      sample: 2.138089935299395,
      population: 2,
      sampleVariance: 4.571428571428571,
      populationVariance: 4,
      mean: 5,
      count: 8,
      squares: 32,
      error: 0.7559289460184544,
      relative: '42.7618%',
    },
  },
  {
    values: { numbers: '10, 12, 23, 23, 16, 23, 21, 16' },
    results: {
      sample: 5.237229365663817,
      population: 4.898979485566356,
      sampleVariance: 27.428571428571427,
      populationVariance: 24,
      mean: 18,
      count: 8,
      squares: 192,
      error: 1.8516401995451026,
      relative: '29.0957%',
    },
  },
  {
    values: { numbers: '-2 -1 0 1 2' },
    results: {
      sample: 1.5811388300841898,
      population: 1.4142135623730951,
      sampleVariance: 2.5,
      populationVariance: 2,
      mean: 0,
      count: 5,
      squares: 10,
      error: 0.7071067811865476,
      relative: 'Not defined: the mean is 0',
    },
  },
  {
    values: { numbers: '5' },
    results: {
      sample: 'Needs two numbers or more',
      population: 0,
      sampleVariance: 'Needs two numbers or more',
      populationVariance: 0,
      mean: 5,
      count: 1,
      squares: 0,
      error: 'Needs two numbers or more',
      relative: 'Needs two numbers or more',
    },
  },
  {
    values: { numbers: '1.5\n2.5\n2.5\n2.75\n3.25\n4.75' },
    results: {
      sample: 1.0810874155219827,
      population: 0.986893273527251,
      sampleVariance: 1.16875,
      populationVariance: 0.9739583333333334,
      mean: 2.875,
      count: 6,
      squares: 5.84375,
      error: 0.4413520892288454,
      relative: '37.603%',
    },
  },
]

export const invalid = [{ values: { numbers: '' } }, { values: { numbers: '1 2 x' } }]
