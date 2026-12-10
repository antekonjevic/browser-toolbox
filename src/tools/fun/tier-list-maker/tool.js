// A tier list: items sorted into the rows S to F, with the rest waiting below.
export const TIERS = [
  { id: 'S', color: '#ff7f7f' },
  { id: 'A', color: '#ffbf7f' },
  { id: 'B', color: '#ffdf7f' },
  { id: 'C', color: '#ffff7f' },
  { id: 'D', color: '#bfff7f' },
  { id: 'F', color: '#7fbfff' },
]
export const POOL = 'pool'
export const MOST = 100
// Longer names are cut: an item is a label, not a sentence.
const LONGEST = 40

const PLACES = [...TIERS.map((tier) => tier.id), POOL]
export const EMPTY = Object.fromEntries(PLACES.map((place) => [place, []]))

const everything = (list) => PLACES.flatMap((place) => list[place])

export const countItems = (list) => everything(list).length

/**
 * Adds the items of a text (one per line, or with commas between them) to the
 * ones that wait. An item that is on the board already is not added again,
 * and nothing is added to a full board.
 */
export function addItems(list, text) {
  const have = new Set(everything(list))
  const fresh = []
  for (const part of text.split(/[\n,]/)) {
    const item = Array.from(part.trim()).slice(0, LONGEST).join('').trim()
    if (item === '' || have.has(item) || have.size >= MOST) continue
    have.add(item)
    fresh.push(item)
  }
  return fresh.length === 0 ? list : { ...list, [POOL]: [...list[POOL], ...fresh] }
}

export const removeItem = (list, item) =>
  Object.fromEntries(PLACES.map((place) => [place, list[place].filter((one) => one !== item)]))

/** Puts an item at the end of a tier, or back among the ones that wait. */
export function moveItem(list, item, place) {
  const without = removeItem(list, item)
  return { ...without, [place]: [...without[place], item] }
}

/** Everything back to waiting, the ranked items first, in the order of their tiers. */
export const startOver = (list) => ({ ...EMPTY, [POOL]: everything(list) })

export const placeName = (place) => (place === POOL ? 'the unranked items' : `tier ${place}`)

/** The ranked tiers as text, one line each: "S: this, that". */
export const listText = (list) =>
  TIERS.filter((tier) => list[tier.id].length > 0)
    .map((tier) => `${tier.id}: ${list[tier.id].join(', ')}`)
    .join('\n')

export const SAMPLE = 'Apples, Bananas, Cherries, Grapes, Oranges, Pears'
