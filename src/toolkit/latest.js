// For tools whose work is slow by design (a password hash).

/**
 * Wraps a slow async function for use while the user types. Every call waits
 * `pause` milliseconds; if another call has been made by then, the earlier one
 * gives `skipped` without doing the work. Only the last call of a burst runs.
 */
export function onlyLatest(run, { pause = 150, skipped = '' } = {}) {
  let latest = 0
  return async (...args) => {
    const turn = ++latest
    await new Promise((resolve) => setTimeout(resolve, pause))
    return turn === latest ? run(...args) : skipped
  }
}
