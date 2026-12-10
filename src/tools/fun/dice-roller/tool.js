export const again = 'Roll again'

const SIDES = [4, 6, 8, 10, 12, 20, 100]

export const fields = [
  {
    id: 'count',
    type: 'number',
    label: 'Number of dice',
    default: 2,
    min: 1,
    max: 100,
    integer: true,
  },
  {
    id: 'sides',
    type: 'select',
    label: 'Sides',
    data: SIDES.map((sides) => ({ value: String(sides), label: `d${sides}` })),
    default: '6',
  },
  {
    id: 'modifier',
    type: 'number',
    label: 'Add to the total',
    default: 0,
    min: -1000,
    max: 1000,
    integer: true,
  },
]

/** Rolls the dice. `notation` is the roll in the usual shorthand, such as 2d6+3. */
export function build({ count, sides, modifier }, random) {
  const rolls = Array.from({ length: count }, () => 1 + random.int(Number(sides)))
  const sum = rolls.reduce((total, roll) => total + roll, 0)
  const sign = modifier < 0 ? '−' : '+'
  return {
    notation: `${count}d${sides}${modifier === 0 ? '' : `${sign}${Math.abs(modifier)}`}`,
    rolls,
    total: sum + modifier,
  }
}

export const examples = [
  {
    values: { count: 2, sides: '6' },
    seed: 1,
    output: { notation: '2d6', rolls: [2, 2], total: 4 },
  },
  {
    values: { count: 4, sides: '20', modifier: 3 },
    seed: 2,
    output: { notation: '4d20+3', rolls: [9, 3, 1, 3], total: 19 },
  },
  {
    values: { count: 1, sides: '100', modifier: -5 },
    seed: 3,
    output: { notation: '1d100−5', rolls: [29], total: 24 },
  },
]
