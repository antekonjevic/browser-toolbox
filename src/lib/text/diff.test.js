import { describe, expect, it } from 'vitest'
import { compareTexts, diffLines, diffSequences, diffWords, foldUnchanged } from './diff.js'

const types = (steps) => steps.map((step) => step.type[0]).join('')
const chars = (text) => text.split('')

/** Replays the steps on a to check that they give b. */
function replay(a, steps) {
  return steps.filter((step) => step.type !== 'removed').map((step) => step.b)
}

describe('diffSequences', () => {
  it('finds the fewest steps between two lists', () => {
    expect(types(diffSequences(chars('abcabba'), chars('cbabac')))).toMatch(/^[sra]+$/)
    const steps = diffSequences(chars('abcabba'), chars('cbabac'))
    expect(steps.filter((step) => step.type !== 'same')).toHaveLength(5)
  })

  it('says where every step is in both lists', () => {
    expect(diffSequences(['a', 'b', 'c'], ['a', 'x', 'c'])).toEqual([
      { type: 'same', a: 0, b: 0 },
      { type: 'removed', a: 1 },
      { type: 'added', b: 1 },
      { type: 'same', a: 2, b: 2 },
    ])
  })

  it('handles lists that are equal, empty or have nothing in common', () => {
    expect(types(diffSequences(['a', 'b'], ['a', 'b']))).toBe('ss')
    expect(diffSequences([], [])).toEqual([])
    expect(types(diffSequences([], ['a', 'b']))).toBe('aa')
    expect(types(diffSequences(['a', 'b'], []))).toBe('rr')
    expect(types(diffSequences(['a'], ['b']))).toBe('ra')
  })

  it('handles additions and removals at the start, in the middle and at the end', () => {
    expect(types(diffSequences(chars('bcd'), chars('abcd')))).toBe('asss')
    expect(types(diffSequences(chars('abcd'), chars('abxcd')))).toBe('ssass')
    expect(types(diffSequences(chars('abcd'), chars('abc')))).toBe('sssr')
    expect(types(diffSequences(chars('aXbYc'), chars('abc')))).toBe('srsrs')
  })

  it('always gives steps that lead from the first list to the second', () => {
    const cases = [
      ['kitten', 'sitting'],
      ['the quick brown fox', 'a quick brown dog jumps'],
      ['aaaa', 'aa'],
      ['abab', 'baba'],
      ['', 'abc'],
    ]
    for (const [from, to] of cases) {
      const [a, b] = [chars(from), chars(to)]
      const steps = diffSequences(a, b)
      expect(
        replay(a, steps)
          .map((index) => b[index])
          .join(''),
      ).toBe(to)
      expect(
        steps
          .filter((step) => step.type !== 'added')
          .map((step) => a[step.a])
          .join(''),
      ).toBe(from)
    }
  })

  it('gives up past the limit of edits', () => {
    const [a, b] = [chars('abcdef'), chars('uvwxyz')]
    expect(diffSequences(a, b, 11)).toBeNull()
    expect(diffSequences(a, b, 12)).toHaveLength(12)
  })
})

describe('diffWords', () => {
  it('marks the words that differ on both sides', () => {
    expect(diffWords('2 red apples', '3 red green apples')).toEqual([
      [
        { text: '2', changed: true },
        { text: ' red apples', changed: false },
      ],
      [
        { text: '3', changed: true },
        { text: ' red', changed: false },
        { text: ' green', changed: true },
        { text: ' apples', changed: false },
      ],
    ])
  })

  it('treats punctuation as words of its own', () => {
    const [before, after] = diffWords('total = a + b;', 'total = a - b;')
    expect(before.filter((part) => part.changed)).toEqual([{ text: '+', changed: true }])
    expect(after.filter((part) => part.changed)).toEqual([{ text: '-', changed: true }])
  })

  it('gives nothing for lines that share no word, only spaces', () => {
    expect(diffWords('bread and butter', 'three green apples')).toBeUndefined()
    expect(diffWords('', 'new')).toBeUndefined()
    expect(diffWords('old', '')).toBeUndefined()
  })

  it('gives nothing for very long lines', () => {
    expect(diffWords('a '.repeat(1001), 'a b')).toBeUndefined()
    expect(diffWords('a b', 'a '.repeat(1001))).toBeUndefined()
  })

  it('gives nothing for lines that differ in too many places', () => {
    const before = Array.from({ length: 150 }, (_, i) => `a${i}`).join(' ')
    const after = Array.from({ length: 150 }, (_, i) => `b${i}`).join(' ')
    expect(diffWords(before, after)).toBeUndefined()
  })
})

describe('diffLines', () => {
  it('gives rows with line numbers in both texts', () => {
    const { rows, approximate } = diffLines('a\nb\nc', 'a\nc\nd')
    expect(approximate).toBe(false)
    expect(rows).toEqual([
      { type: 'same', text: 'a', left: 1, right: 1 },
      { type: 'removed', text: 'b', left: 2 },
      { type: 'same', text: 'c', left: 3, right: 2 },
      { type: 'added', text: 'd', right: 3 },
    ])
  })

  it('reads any kind of line ending', () => {
    expect(diffLines('a\r\nb', 'a\nb').rows.every((row) => row.type === 'same')).toBe(true)
  })

  it('can ignore capitals and spacing, and then shows the first text', () => {
    expect(diffLines('Hello  World ', 'hello world').rows[0].type).toBe('removed')
    expect(diffLines('Hello  World ', 'hello world', { ignoreCase: true }).rows[0].type).toBe(
      'removed',
    )
    expect(
      diffLines('Hello  World ', 'hello world', { ignoreCase: true, ignoreSpace: true }).rows,
    ).toEqual([{ type: 'same', text: 'Hello  World ', left: 1, right: 1 }])
  })

  it('matches each changed line with the new line it shares words with', () => {
    const { rows } = diffLines('bread\n2 apples\nold tea', '3 apples\nnew coffee\nnew tea')
    const marked = rows.filter((row) => row.parts).map((row) => `${row.type}: ${row.text}`)
    expect(marked).toEqual([
      'removed: 2 apples',
      'removed: old tea',
      'added: 3 apples',
      'added: new tea',
    ])
    expect(rows.find((row) => row.text === 'bread').parts).toBeUndefined()
    expect(rows.find((row) => row.text === 'new coffee').parts).toBeUndefined()
  })

  it('only looks a few lines ahead for a match', () => {
    const fresh = [...Array.from({ length: 6 }, (_, i) => `x${i}`), 'apples 3']
    const { rows } = diffLines('apples 2', fresh.join('\n'))
    expect(rows.some((row) => row.parts)).toBe(false)
  })

  it('shows texts with too little in common as removed and added in full', () => {
    const lines = (name) => Array.from({ length: 600 }, (_, i) => `${name} ${i}`).join('\n')
    const { rows, approximate } = diffLines(lines('old'), lines('new'))
    expect(approximate).toBe(true)
    expect(rows).toHaveLength(1200)
    expect(rows[0]).toMatchObject({ type: 'removed', left: 1 })
    expect(rows[600]).toMatchObject({ type: 'added', right: 1 })
  })
})

describe('foldUnchanged', () => {
  const same = (count) => Array.from({ length: count }, () => ({ type: 'same' }))
  const types = (rows) => rows.map((row) => (row.type === 'gap' ? row.count : row.type[0]))

  it('keeps three lines around each change and counts the rest', () => {
    const rows = [...same(5), { type: 'removed' }, { type: 'added' }, ...same(9), { type: 'added' }]
    expect(types(foldUnchanged(rows))).toEqual([
      2,
      's',
      's',
      's',
      'r',
      'a',
      's',
      's',
      's',
      3,
      's',
      's',
      's',
      'a',
    ])
  })

  it('folds nothing when changes are close, and everything when there are none', () => {
    const close = [{ type: 'added' }, ...same(6), { type: 'removed' }]
    expect(foldUnchanged(close)).toEqual(close)
    expect(foldUnchanged(same(4))).toEqual([{ type: 'gap', count: 4 }])
    expect(foldUnchanged([])).toEqual([])
  })
})

describe('compareTexts', () => {
  it('counts the lines, sums them up and writes the comparison as text', () => {
    const result = compareTexts('milk\nbread\ncoffee', 'milk\ntea\ncoffee\nsugar')
    expect(result).toMatchObject({
      added: 2,
      removed: 1,
      unchanged: 2,
      summary: '1 line removed, 2 lines added, 2 lines unchanged.',
      approximate: false,
      text: '  milk\n- bread\n+ tea\n  coffee\n+ sugar',
    })
    expect(result.rows.map((row) => row.type)).toEqual([
      'same',
      'removed',
      'added',
      'same',
      'added',
    ])
    expect(compareTexts('a\nb', 'a').summary).toBe(
      '1 line removed, 0 lines added, 1 line unchanged.',
    )
  })

  it('says when the texts are the same, with the options it is given', () => {
    expect(
      compareTexts('Hello  World ', 'hello world', { ignoreCase: true, ignoreSpace: true }),
    ).toEqual({
      added: 0,
      removed: 0,
      unchanged: 1,
      summary: 'The two texts are the same.',
      approximate: false,
      rows: [{ type: 'same', text: 'Hello  World ', left: 1, right: 1 }],
      text: '',
    })
    expect(compareTexts('Hello', 'hello').added).toBe(1)
    // Texts that are the same are never folded away.
    expect(compareTexts('a\nb', 'a\nb', { changesOnly: true }).rows).toHaveLength(2)
  })

  it('folds unchanged lines only when asked to', () => {
    const lines = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`)
    const changed = lines.map((line) => (line === 'line 6' ? 'line six' : line))
    const whole = compareTexts(lines.join('\n'), changed.join('\n'))
    const folded = compareTexts(lines.join('\n'), changed.join('\n'), { changesOnly: true })
    expect(whole.rows).toHaveLength(13)
    expect(folded.rows.map((row) => row.type)).toEqual([
      'gap',
      'same',
      'same',
      'same',
      'removed',
      'added',
      'same',
      'same',
      'same',
      'gap',
    ])
    expect(folded.rows[0].count).toBe(2)
    expect(folded.rows.at(-1).count).toBe(3)
    // The text to copy has every line either way.
    expect(folded.text).toBe(whole.text)
  })
})
