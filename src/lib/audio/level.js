// How loud a stretch of sound is. Samples run from -1 to 1; full scale is 1.

/** The loudness of the samples: the root of the mean of their squares. */
export function loudness(samples) {
  let sum = 0
  for (const sample of samples) sum += sample * sample
  return samples.length ? Math.sqrt(sum / samples.length) : 0
}

/** The sample that is furthest from zero, as a distance. */
export function peakOf(samples) {
  let peak = 0
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  return peak
}

/** A level in decibels below full scale: 1 is 0 dB, a tenth is -20 dB, nothing is -Infinity. */
export const toDecibels = (level) => (level > 0 ? 20 * Math.log10(level) : -Infinity)

/** "-23.4 dB", written with a real minus sign (U+2212); "Silence" for no sound at all. */
export function decibelText(level) {
  if (!(level > 0)) return 'Silence'
  const tenths = Math.round(toDecibels(level) * 10)
  if (tenths === 0) return '0 dB'
  return `${tenths < 0 ? '\u{2212}' : '+'}${Math.abs(tenths) / 10} dB`
}

/**
 * Where a level stands on a meter that runs from `floor` decibels (empty) to
 * 0 dB (full), as a whole number from 0 to 100.
 */
export function meterPercent(level, floor = -60) {
  const share = 1 - toDecibels(level) / floor
  return Math.round(Math.min(1, Math.max(0, share)) * 100)
}
