import { describe, expect, it } from 'vitest'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { WORD_COUNT, drawWords, scoreTest, splitTyped, wordStates } from './tool.js'

const TARGETS = ['the', 'quick', 'brown', 'fox', 'jumps']

describe('typing speed test', () => {
  it('draws plain lowercase words, never one twice in a row', () => {
    const words = drawWords(WORD_COUNT, cryptoRandom())
    expect(words).toHaveLength(300)
    expect(words.every((word) => /^[a-z]{3,9}$/.test(word))).toBe(true)
    expect(words.some((word, i) => word === words[i - 1])).toBe(false)
    // Every one of the 249 words comes up sooner or later.
    expect(new Set(drawWords(20_000, cryptoRandom())).size).toBe(249)
    expect(drawWords(5, seededRandom(1))).toEqual(drawWords(5, seededRandom(1)))
  })

  it('cuts what is typed into finished words and the one in progress', () => {
    expect(splitTyped('')).toEqual({ finished: [], pending: '' })
    expect(splitTyped('th')).toEqual({ finished: [], pending: 'th' })
    expect(splitTyped('the ')).toEqual({ finished: ['the'], pending: '' })
    expect(splitTyped(' ')).toEqual({ finished: [], pending: '' })
    // Pasted or dictated text can bring several words at once.
    expect(splitTyped('the  quick\tbr')).toEqual({ finished: ['the', 'quick'], pending: 'br' })
  })

  it('counts five characters as a word, and only words without a mistake', () => {
    // 3 + 5 + 5 letters and three spaces in 15 seconds: 16 characters, 3.2 words, 12.8 a minute.
    expect(scoreTest(TARGETS, ['the', 'quick', 'brown'], '', 15)).toEqual({
      wpm: 13,
      raw: 13,
      accuracy: 100,
      correct: 3,
      wrong: 0,
    })
    // One slip in "quick": that word earns nothing, and 12 of 13 characters were right.
    expect(scoreTest(TARGETS, ['the', 'quack', 'brown'], '', 15)).toEqual({
      wpm: 8,
      raw: 13,
      accuracy: 92,
      correct: 2,
      wrong: 1,
    })
  })

  it('counts an unfinished word as far as it is right', () => {
    expect(scoreTest(TARGETS, ['the'], 'qui', 60)).toMatchObject({ wpm: 1, raw: 1, accuracy: 100 })
    expect(scoreTest(TARGETS, ['the'], 'qui', 6)).toMatchObject({ wpm: 14, raw: 14 })
    // A wrong start earns nothing, and its characters count against the accuracy.
    expect(scoreTest(TARGETS, ['the'], 'qxi', 6)).toMatchObject({ wpm: 8, raw: 14, accuracy: 83 })
  })

  it('takes extra and missing letters as mistakes, and nothing typed as nothing wrong', () => {
    expect(scoreTest(TARGETS, ['thee'], '', 60)).toMatchObject({
      accuracy: 75,
      correct: 0,
      wrong: 1,
    })
    expect(scoreTest(TARGETS, ['th'], '', 60)).toMatchObject({
      accuracy: 100,
      correct: 0,
      wrong: 1,
    })
    expect(scoreTest(TARGETS, [], '', 30)).toEqual({
      wpm: 0,
      raw: 0,
      accuracy: 100,
      correct: 0,
      wrong: 0,
    })
    // Typed past the last word.
    expect(scoreTest(['a'], ['a'], 'more', 60)).toMatchObject({ accuracy: 20, correct: 1 })
  })

  it('says how each word looks while typing', () => {
    expect(wordStates(TARGETS, ['the', 'quack'], 'br')).toEqual([
      'right',
      'wrong',
      'current',
      'ahead',
      'ahead',
    ])
    expect(wordStates(TARGETS, [], '')[0]).toBe('current')
    expect(wordStates(TARGETS, [], 'tx')[0]).toBe('slip')
  })
})
