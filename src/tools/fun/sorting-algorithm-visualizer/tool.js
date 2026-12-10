// Six ways to sort, each written out as the steps it takes: which two values
// it compares, which it swaps, which it writes.
import { shuffle } from '#lib/text/lists.js'

export const ALGORITHM_FIELD = {
  id: 'algorithm',
  type: 'select',
  label: 'Algorithm',
  data: [
    { value: 'bubble', label: 'Bubble sort' },
    { value: 'insertion', label: 'Insertion sort' },
    { value: 'selection', label: 'Selection sort' },
    { value: 'merge', label: 'Merge sort' },
    { value: 'quick', label: 'Quick sort' },
    { value: 'heap', label: 'Heap sort' },
  ],
  default: 'bubble',
}

export const ORDER_FIELD = {
  id: 'order',
  type: 'segmented',
  label: 'Starting order',
  data: [
    { value: 'random', label: 'Random' },
    { value: 'nearly', label: 'Nearly sorted' },
    { value: 'reversed', label: 'Reversed' },
  ],
  default: 'random',
}

// Steps a second, from slow enough to follow to fast enough for a hundred bars.
export const SPEEDS = [2, 5, 10, 20, 40, 80, 160, 320]

/** The values 1 to `count` in the order the sorting starts from. */
export function startValues(count, order, random) {
  const sorted = Array.from({ length: count }, (_, i) => i + 1)
  if (order === 'reversed') return sorted.reverse()
  if (order === 'random') return shuffle(sorted, random)
  // Nearly sorted: a few neighbors change places.
  for (let swaps = Math.ceil(count / 10); swaps > 0; swaps--) {
    const at = random.int(count - 1)
    ;[sorted[at], sorted[at + 1]] = [sorted[at + 1], sorted[at]]
  }
  return sorted
}

const SORTS = {
  bubble(a, { compare, swap }) {
    for (let end = a.length - 1; end > 0; end--) {
      let swapped = false
      for (let i = 0; i < end; i++) {
        compare(i, i + 1)
        if (a[i] > a[i + 1]) {
          swap(i, i + 1)
          swapped = true
        }
      }
      // A pass without a swap: everything is in order.
      if (!swapped) break
    }
  },

  insertion(a, { compare, swap }) {
    for (let i = 1; i < a.length; i++) {
      for (let j = i; j > 0; j--) {
        compare(j - 1, j)
        if (a[j - 1] <= a[j]) break
        swap(j - 1, j)
      }
    }
  },

  selection(a, { compare, swap }) {
    for (let i = 0; i < a.length - 1; i++) {
      let least = i
      for (let j = i + 1; j < a.length; j++) {
        compare(least, j)
        if (a[j] < a[least]) least = j
      }
      if (least !== i) swap(i, least)
    }
  },

  merge(a, { compare, write }) {
    const sort = (from, to) => {
      if (to - from < 1) return
      const middle = Math.floor((from + to) / 2)
      sort(from, middle)
      sort(middle + 1, to)
      const left = a.slice(from, middle + 1)
      const right = a.slice(middle + 1, to + 1)
      let [l, r] = [0, 0]
      for (let at = from; at <= to; at++) {
        if (l < left.length && r < right.length) compare(from + l, middle + 1 + r)
        const fromLeft = r >= right.length || (l < left.length && left[l] <= right[r])
        write(at, fromLeft ? left[l++] : right[r++])
      }
    }
    sort(0, a.length - 1)
  },

  quick(a, { compare, swap }) {
    const sort = (from, to) => {
      if (from >= to) return
      // Smaller values go in front of `border`; the pivot, the last value, ends up on it.
      let border = from
      for (let i = from; i < to; i++) {
        compare(i, to)
        if (a[i] < a[to]) {
          if (i !== border) swap(i, border)
          border += 1
        }
      }
      if (border !== to) swap(border, to)
      sort(from, border - 1)
      sort(border + 1, to)
    }
    sort(0, a.length - 1)
  },

  heap(a, { compare, swap }) {
    // Lets the value at `root` sink until both values below it are smaller.
    const sink = (root, size) => {
      for (let child = root * 2 + 1; child < size; child = root * 2 + 1) {
        if (child + 1 < size) {
          compare(child, child + 1)
          if (a[child + 1] > a[child]) child += 1
        }
        compare(root, child)
        if (a[root] >= a[child]) return
        swap(root, child)
        root = child
      }
    }
    for (let root = Math.floor(a.length / 2) - 1; root >= 0; root--) sink(root, a.length)
    for (let end = a.length - 1; end > 0; end--) {
      swap(0, end)
      sink(0, end)
    }
  },
}

/**
 * The steps an algorithm takes to sort `values`, in order: `{ kind:
 * 'compare', i, j }`, `{ kind: 'swap', i, j }` or `{ kind: 'write', i, value }`.
 */
export function sortSteps(algorithm, values) {
  const a = [...values]
  const steps = []
  SORTS[algorithm](a, {
    compare: (i, j) => steps.push({ kind: 'compare', i, j }),
    swap(i, j) {
      ;[a[i], a[j]] = [a[j], a[i]]
      steps.push({ kind: 'swap', i, j })
    },
    write(i, value) {
      a[i] = value
      steps.push({ kind: 'write', i, value })
    },
  })
  return steps
}

/**
 * The row after the first `position` steps, with the counts so far and the
 * positions the last step touched.
 */
export function stateAt(values, steps, position) {
  const row = [...values]
  let comparisons = 0
  let writes = 0
  for (const step of steps.slice(0, position)) {
    if (step.kind === 'compare') comparisons += 1
    else if (step.kind === 'swap') {
      ;[row[step.i], row[step.j]] = [row[step.j], row[step.i]]
      writes += 2
    } else {
      row[step.i] = step.value
      writes += 1
    }
  }
  const last = steps[position - 1]
  return {
    row,
    comparisons,
    writes,
    kind: last?.kind ?? null,
    touched: last ? [last.i, ...(last.kind === 'write' ? [] : [last.j])] : [],
  }
}

/** A step in words, with positions counted from 1. */
export function stepText(step) {
  if (!step) return 'Nothing has happened yet.'
  if (step.kind === 'compare') return `Compared positions ${step.i + 1} and ${step.j + 1}.`
  if (step.kind === 'swap') return `Swapped positions ${step.i + 1} and ${step.j + 1}.`
  return `Wrote ${step.value} to position ${step.i + 1}.`
}
