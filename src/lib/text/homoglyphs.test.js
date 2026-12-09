import { describe, expect, it } from 'vitest'
import { findHomoglyphs } from './homoglyphs.js'

const char = (...codes) => String.fromCodePoint(...codes)
// Cyrillic а, о, с and е; Greek ο; Armenian օ.
const [A, O, C, E] = [char(0x430), char(0x43e), char(0x441), char(0x435)]
const GREEK_O = char(0x3bf)
const ARMENIAN_O = char(0x585)
// "привет" and "да": Russian words with letters that look like nothing Latin.
const RUSSIAN = char(0x43f, 0x440, 0x438, 0x432, 0x435, 0x442)

const found = (text) => findHomoglyphs(text).map(({ script, latin }) => `${script} ${latin}`)

describe('findHomoglyphs', () => {
  it('finds a look-alike inside a Latin word, and says where and what it is', () => {
    expect(findHomoglyphs(`p${A}ypal`)).toEqual([
      { from: 1, to: 2, char: A, script: 'Cyrillic', latin: 'a' },
    ])
  })

  it('knows Cyrillic, Greek and Armenian look-alikes', () => {
    expect(found(`g${O}${GREEK_O}${ARMENIAN_O}gle`)).toEqual([
      'Cyrillic o',
      'Greek o',
      'Armenian o',
    ])
  })

  it('finds a word made only of look-alikes when the text is otherwise Latin', () => {
    expect(found(`${C}${O}${C}${O} is not coco`)).toEqual([
      'Cyrillic c',
      'Cyrillic o',
      'Cyrillic c',
      'Cyrillic o',
    ])
    expect(found(`${C}${O}${C}${O}2`)).toHaveLength(4)
  })

  it('leaves real Russian alone, also its words made of look-alike letters', () => {
    expect(found(`${RUSSIAN}, ${A} ${C}${O}${C}${O}`)).toEqual([])
  })

  it('still finds a look-alike mixed into a Latin word in a Russian text', () => {
    expect(found(`${RUSSIAN} p${A}ypal ${E}`)).toEqual(['Cyrillic a'])
  })

  it('judges each alphabet on its own', () => {
    // Russian text does not make a lone Greek omicron genuine.
    expect(found(`${RUSSIAN} ${GREEK_O}`)).toEqual(['Greek o'])
  })

  it('always finds full-width and mathematical letters and digits', () => {
    expect(found(`${char(0xff21)}${char(0xff11)} ${char(0x1d41a)}`)).toEqual([
      'Full-width A',
      'Full-width 1',
      'Mathematical a',
    ])
    expect(findHomoglyphs(char(0x1d41a))[0]).toMatchObject({ from: 0, to: 2 })
  })

  it('leaves other characters of those ranges, accents and other scripts alone', () => {
    // A full-width exclamation mark, a mathematical Greek letter, é, Chinese, a superscript.
    expect(found(`${char(0xff01)} ${char(0x1d6fc)} café 漢字 x${char(0xb2)}`)).toEqual([])
    expect(findHomoglyphs('')).toEqual([])
  })
})
