// Descriptive statistics of a list of numbers.
import { ToolError } from '#toolkit/tool-error.js'

/** The sum, with the rounding of each addition carried along (Neumaier), so that 0.1 + 0.2 + 0.3 is 0.6. */
export function total(values) {
  let sum = 0
  let lost = 0
  for (const value of values) {
    const next = sum + value
    lost += Math.abs(sum) >= Math.abs(value) ? sum - next + value : value - next + sum
    sum = next
  }
  return sum + lost
}

export const mean = (values) => total(values) / values.length

export const ascending = (values) => [...values].sort((a, b) => a - b)

/** The middle number of a sorted list, or halfway between the two middle ones. */
export function median(sorted) {
  const half = sorted.length >> 1
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}

/** The numbers that appear most often, smallest first. None when every number appears once. */
export function modes(values) {
  const counts = new Map()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  const most = Math.max(...counts.values())
  if (most === 1) return { values: [], times: 1 }
  const found = [...counts].filter(([, count]) => count === most).map(([value]) => value)
  return { values: ascending(found), times: most }
}

/** The sum of the squared distances from the mean. */
export function squares(values) {
  const middle = mean(values)
  return total(values.map((value) => (value - middle) ** 2))
}

/** The variance: of a `sample` (divided by n - 1) or of a whole population (by n). */
export const variance = (values, sample) => squares(values) / (values.length - (sample ? 1 : 0))

/** Positive numbers only: the nth root of their product. */
export const geometricMean = (values) =>
  Math.exp(total(values.map((value) => Math.log(value))) / values.length)

/** Positive numbers only: the count divided by the sum of the reciprocals. */
export const harmonicMean = (values) => values.length / total(values.map((value) => 1 / value))

export const PERCENTILE_METHODS = [
  { value: 'inclusive', label: 'Between the numbers, inclusive (Excel PERCENTILE.INC)' },
  { value: 'exclusive', label: 'Between the numbers, exclusive (Excel PERCENTILE.EXC)' },
  { value: 'nearest', label: 'Nearest rank (always one of the numbers)' },
]

/**
 * The value below which `percent` percent of a sorted list lies. Three usual
 * methods: `inclusive` (the first number is the 0th percentile and the last
 * the 100th, straight lines between: Excel PERCENTILE.INC, the default of
 * NumPy and R), `exclusive` (ranks from 1 to n at p × (n + 1): Excel
 * PERCENTILE.EXC, with no answer near the ends) and `nearest` (the number at
 * rank p × n, rounded up). Returns null where the exclusive method has no answer.
 */
export function percentile(sorted, percent, method = 'inclusive') {
  const count = sorted.length
  if (!(percent >= 0 && percent <= 100)) {
    throw new ToolError('A percentile is from 0 to 100.')
  }
  if (method === 'nearest') return sorted[Math.max(1, Math.ceil((percent / 100) * count)) - 1]
  const place =
    method === 'exclusive' ? (percent / 100) * (count + 1) - 1 : (percent / 100) * (count - 1)
  // A hair of tolerance: 25% of 8 must not land beside the whole number it is.
  const whole = Math.floor(place + 1e-9)
  if (whole < 0 || whole > count - 1) return null
  const part = Math.max(0, place - whole)
  if (part < 1e-9 || whole === count - 1) return part < 1e-9 ? sorted[whole] : null
  return sorted[whole] + part * (sorted[whole + 1] - sorted[whole])
}

/** How many numbers of the list are below a value, and how many equal it. */
export function standing(values, value) {
  let below = 0
  let equal = 0
  for (const one of values) {
    if (one < value) below += 1
    else if (one === value) equal += 1
  }
  return { below, equal }
}
