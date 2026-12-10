// Waits between retries: exponential backoff, with a cap and with the usual kinds of jitter.

/** A number from 0 up to, not including, 1, from a tool's random source. */
const fraction = (random) => random.int(2 ** 32) / 2 ** 32

/**
 * The wait before each retry: [{ retry, least, most, wait, total }], all in
 * the unit of `base`. Retry 1 waits `base`, and each one after it `factor`
 * times longer, never more than `cap` (null for no cap). `jitter` says how
 * much of a wait is left to chance:
 *
 * - 'none': the whole wait is fixed.
 * - 'full': anything from 0 to the wait.
 * - 'equal': half of the wait is fixed, the other half is anything from 0 to it.
 * - 'decorrelated': anything from `base` to 3 times the wait before; `factor` is not used.
 *
 * `least` and `most` are what a wait can be at best and at worst, `wait` is
 * what this draw gave, and `total` is the time waited up to and with it.
 */
export function backoffPlan({ base, factor = 2, cap = null, retries, jitter = 'none' }, random) {
  const limit = cap ?? Infinity
  const rows = []
  let total = 0
  let last = base
  let widest = base
  for (let retry = 1; retry <= retries; retry++) {
    const ceiling = Math.min(limit, base * factor ** (retry - 1))
    let [least, most, wait] = [ceiling, ceiling, ceiling]
    if (jitter === 'full') {
      least = 0
      wait = fraction(random) * ceiling
    } else if (jitter === 'equal') {
      least = ceiling / 2
      wait = least + fraction(random) * least
    } else if (jitter === 'decorrelated') {
      widest = Math.min(limit, widest * 3)
      least = Math.min(limit, base)
      most = widest
      wait = Math.min(limit, base + fraction(random) * (last * 3 - base))
      last = wait
    }
    total += wait
    rows.push({ retry, least, most, wait, total })
  }
  return rows
}
