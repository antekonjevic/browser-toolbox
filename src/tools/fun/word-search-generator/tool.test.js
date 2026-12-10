import { describe, expect, it } from 'vitest'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { defaultValues } from '#toolkit/fields.js'
import { build, fields, readWords } from './tool.js'

const defaults = defaultValues(fields)
const make = (values, random = cryptoRandom()) => build({ ...defaults, ...values }, random)
const ANIMALS =
  'elephant\ngiraffe\nzebra\nlion\nhippopotamus\nrhinoceros\nmeerkat\nantelope\nbuffalo'

/** The letters a placed word covers, read from the grid. */
const read = ({ rows }, { row, column, down, right, length }) =>
  Array.from({ length }, (_, i) => rows[row + down * i][column + right * i]).join('')

describe('word search generator', () => {
  it('hides every word where it says, and marks exactly those squares', () => {
    for (let round = 0; round < 20; round++) {
      const puzzle = make({ words: ANIMALS, size: 14, backwards: true })
      expect(puzzle.placed.map((spot) => read(puzzle, spot)).sort()).toEqual(
        ANIMALS.toUpperCase().split('\n').sort(),
      )
      const marked = new Set(
        puzzle.placed.flatMap(({ row, column, down, right, length }) =>
          Array.from({ length }, (_, i) => `${row + down * i},${column + right * i}`),
        ),
      )
      const answers = puzzle.answers.flatMap((cells, row) =>
        cells.flatMap((answer, column) => (answer ? [`${row},${column}`] : [])),
      )
      expect(new Set(answers)).toEqual(marked)
    }
  })

  it('keeps to the directions that are switched on', () => {
    const ways = (values) =>
      new Set(
        Array.from({ length: 30 }, () => make({ words: ANIMALS, size: 14, ...values }))
          .flatMap((puzzle) => puzzle.placed)
          .map(({ down, right }) => `${down},${right}`),
      )
    expect(ways({ diagonal: false })).toEqual(new Set(['0,1', '1,0']))
    expect(ways({})).toEqual(new Set(['0,1', '1,0', '1,1', '-1,1']))
    expect(ways({ backwards: true }).size).toBe(8)
  })

  it('reads words without spaces and marks, and drops repeats', () => {
    const words = readWords("Ice cream\nice-cream\n  \nrock 'n' roll\nR2-D2\nstraße", 20)
    expect(words.map((word) => word.letters.join(''))).toEqual([
      'ICECREAM',
      'ROCKNROLL',
      'R2D2',
      'STRASSE',
    ])
    expect(words[0].label).toBe('Ice cream')
  })

  it('fills the grid from the alphabet of the words', () => {
    const latin = make({ words: 'cat\ndog', size: 30 }, seededRandom(1))
    expect(latin.rows.flat().join('')).toMatch(/^[A-Z]{900}$/)
    expect(new Set(latin.rows.flat()).size).toBe(26)
    const greek = make({ words: 'γάτα\nσκύλος', size: 10 }, seededRandom(1))
    expect(new Set(greek.rows.flat())).toEqual(new Set('ΓΆΤΑΣΚΎΛΟ'))
  })

  it('lists the words in alphabetical order under the grid', () => {
    const { text, words, title } = make({ words: 'pear\nApple\nfig', title: '  Fruit ', size: 6 })
    expect(words).toEqual(['Apple', 'fig', 'pear'])
    expect(title).toBe('Fruit')
    expect(text).toMatch(/^([A-Z]( [A-Z]){5}\n){6}\nApple\nfig\npear$/)
  })
})
