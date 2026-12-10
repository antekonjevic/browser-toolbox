export const again = 'Flip again'

export const fields = [
  {
    id: 'count',
    type: 'number',
    label: 'Number of coins',
    default: 1,
    min: 1,
    max: 1000,
    integer: true,
  },
]

/** Flips fair coins: each lands heads or tails with equal chance. */
export function build({ count }, random) {
  const flips = Array.from({ length: count }, () => (random.int(2) === 0 ? 'heads' : 'tails'))
  const heads = flips.filter((flip) => flip === 'heads').length
  return { flips, heads, tails: count - heads }
}

export const examples = [
  { values: { count: 1 }, seed: 1, output: { flips: ['tails'], heads: 0, tails: 1 } },
  {
    values: { count: 5 },
    seed: 2,
    output: { flips: ['heads', 'heads', 'heads', 'heads', 'tails'], heads: 4, tails: 1 },
  },
]
