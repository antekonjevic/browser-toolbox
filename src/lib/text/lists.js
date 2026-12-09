// Lists as people paste them: one item per line.
import { ToolError } from '#toolkit/tool-error.js'

/** The non-empty lines of a text, without the spaces around them. */
export function listItems(text) {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** A shuffled copy of the list (Fisher–Yates): every order is equally likely. */
export function shuffle(items, random) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random.int(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** `count` items picked at random; with `repeats`, an item can be picked more than once. */
export function pick(items, count, random, repeats = false) {
  if (items.length === 0) throw new ToolError('Enter at least one item, one per line.')
  if (repeats) return Array.from({ length: count }, () => items[random.int(items.length)])
  if (count > items.length) {
    throw new ToolError(
      `The list has ${items.length} ${items.length === 1 ? 'item' : 'items'}, so ${count} cannot be picked without repeats.`,
    )
  }
  return shuffle(items, random).slice(0, count)
}

/**
 * Deals the shuffled items into `count` teams, like cards: team sizes differ
 * by at most one, and the first teams get the extra members.
 */
export function teams(items, count, random) {
  if (items.length < count) {
    throw new ToolError(
      `${count} teams need at least ${count} names; the list has ${items.length}.`,
    )
  }
  const result = Array.from({ length: count }, () => [])
  shuffle(items, random).forEach((item, i) => result[i % count].push(item))
  return result
}
