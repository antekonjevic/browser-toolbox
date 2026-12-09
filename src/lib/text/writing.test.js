import { describe, expect, it } from 'vitest'
import { FILLERS, findFillers, findPassive, sentencesWith } from './writing.js'

const passive = (text) => findPassive(text).map(({ phrase }) => phrase)
const fillers = (text) => findFillers(text).map(({ phrase }) => phrase)

describe('findPassive', () => {
  it('finds a form of "to be" followed by a past participle', () => {
    expect(passive('The cake was eaten. The doors are locked. It will be done.')).toEqual([
      'was eaten',
      'are locked',
      'be done',
    ])
  })

  it('allows up to two adverbs in between', () => {
    expect(passive('It was not written. It was quickly and quietly fixed.')).toEqual([
      'was not written',
    ])
    expect(passive('It is not always seen. It was very badly not made.')).toEqual([
      'is not always seen',
    ])
  })

  it('takes "being" and contractions as part of the construction', () => {
    expect(passive("The bridge is being built. We're told to wait. I'm not paid enough.")).toEqual([
      'is being built',
      "we're told",
      "i'm not paid",
    ])
  })

  it('reads a construction over a line break, and says where it is', () => {
    const text = 'The letter was\n  sent.'
    expect(findPassive(text)).toEqual([{ from: 11, to: 21, phrase: 'was sent' }])
  })

  it('does not reach over punctuation', () => {
    expect(passive('What it was, finished or not, did not matter. It is. Done!')).toEqual([])
  })

  it('leaves active sentences and states alone', () => {
    expect(
      passive('We wrote it. She is happy. They were tired and worried. I am indeed here.'),
    ).toEqual([])
    expect(passive('He is red. They are in need. It was a deed. She was running.')).toEqual([])
  })

  it('finds nothing in a text without words', () => {
    expect(findPassive('')).toEqual([])
    expect(findPassive('12 + 3')).toEqual([])
  })

  it('stops at the end of the text', () => {
    expect(passive('It was')).toEqual([])
    expect(passive('It was not')).toEqual([])
  })
})

describe('sentencesWith', () => {
  it('counts the sentences, and those that hold a found place', () => {
    const text = 'It was done. We did it. It was made and it was sold. 123.'
    expect(sentencesWith(text, findPassive(text))).toEqual({ sentences: 3, holding: 2 })
  })

  it('counts nothing in an empty text', () => {
    expect(sentencesWith('', [])).toEqual({ sentences: 0, holding: 0 })
  })
})

describe('findFillers', () => {
  it('finds filler words, whatever their capitals', () => {
    expect(fillers('Just do it. It is REALLY very simple, basically.')).toEqual([
      'just',
      'really',
      'very',
      'basically',
    ])
  })

  it('finds phrases, also over a line break, and prefers the longer one', () => {
    expect(
      fillers('In order\nto win, we need a little bit of luck, at the end of the day.'),
    ).toEqual(['in order to', 'a little bit', 'at the end of the day'])
  })

  it('reads curly apostrophes as straight ones', () => {
    expect(fillers('For what it’s worth, I think so.')).toEqual(["for what it's worth", 'i think'])
  })

  it('only matches whole words', () => {
    expect(fillers('Justice adjusted the veryfine unjust rule.')).toEqual([])
  })

  it('says where each one is', () => {
    expect(findFillers('It is very odd.')).toEqual([{ from: 6, to: 10, phrase: 'very' }])
  })

  it('lists its phrases in lowercase, each once', () => {
    expect(new Set(FILLERS).size).toBe(FILLERS.length)
    expect(FILLERS.every((phrase) => phrase === phrase.toLowerCase().trim() && phrase !== '')).toBe(
      true,
    )
  })
})
