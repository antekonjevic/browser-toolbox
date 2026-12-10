import { describe, expect, it } from 'vitest'
import { drawText, drawWith, fontOf, FONTS, LAYOUTS, unknownCharacters } from './figlet.js'
import { GLYPH_CODES } from './figlet-fonts.js'

const lines = (art) => art.split('\n')

/** A font of one row with the given glyphs and nothing for the other characters. */
const fontWith = (glyphs, layout, hardblank = '$') => ({
  height: 1,
  hardblank,
  layout,
  glyphs: GLYPH_CODES.map((code) => glyphs[String.fromCharCode(code)] ?? ''),
})

describe('drawText', () => {
  it('draws text in the letters of a font', () => {
    expect(lines(drawText('Hi!', 'standard'))).toEqual([
      ' _   _ _ _',
      '| | | (_) |',
      '| |_| | | |',
      '|  _  | |_|',
      '|_| |_|_(_)',
      '',
    ])
    expect(lines(drawText('Ab', 'bubble'))).toEqual([
      '  _   _',
      ' / \\ / \\',
      '( A | b )',
      ' \\_/ \\_/',
    ])
  })

  it('pushes letters together as the layout says', () => {
    const first = (layout) => lines(drawText('Hi', 'banner', layout)).slice(0, 4)
    expect(first('full')).toEqual([' #     #', ' #     #  #', ' #     #  #', ' #######  #'])
    expect(first('fitted')).toEqual(['#     #', '#     # #', '#     # #', '####### #'])
    expect(first('smushed')).toEqual(['#     #', '#     ##', '#     ##', '########'])
    // Banner is a font whose letters are meant to touch.
    expect(first('font')).toEqual(first('fitted'))
    expect(drawText('Hi', 'banner')).toBe(drawText('Hi', 'banner', 'font'))
  })

  it('lets a letter in only as far as its widest row allows', () => {
    expect(lines(drawText('/,', 'standard'))).toEqual([
      '    __',
      '   / /',
      '  / /',
      ' / /_',
      '/_/( )',
      '   |/',
    ])
  })

  it('merges edges by the rules of the font', () => {
    expect(lines(drawText('<>', 'slant'))).toEqual([
      '  ____',
      ' / /\\ \\',
      '/ /  \\ \\',
      '\\ \\  / /',
      ' \\_\\/_/',
      '',
    ])
  })

  it('draws the later letter over the earlier where a font has no rules', () => {
    expect(lines(drawText('ty', 'shadow'))).toEqual([
      ' |',
      ' __| |   |',
      ' |   |   |',
      '\\__|\\__, |',
      '    ____/',
    ])
  })

  it('keeps the width of a space', () => {
    expect(lines(drawText('a b', 'small'))).toEqual([
      '        _',
      ' __ _  | |__',
      "/ _` | | '_ \\",
      '\\__,_| |_.__/',
      '',
    ])
  })

  it('has the German letters', () => {
    expect(lines(drawText('\u{dc}b', 'mini'))).toEqual(['o o', '| ||_', '|_||_)', ''])
  })

  it('draws each line of the text under the one before, an empty one as an empty line', () => {
    expect(lines(drawText('ab\r\n\ncd', 'mini'))).toEqual([
      '',
      ' _.|_',
      '(_||_)',
      '',
      '',
      '',
      ' _ _|',
      '(_(_|',
      '',
    ])
    expect(drawText('', 'mini')).toBe('')
  })

  it('leaves out what a font has no letter for', () => {
    expect(drawText('a\u{20ac}b\u{1f600}', 'standard')).toBe(drawText('ab', 'standard'))
    expect(drawText('\u{20ac}', 'mini')).toBe('\n\n\n')
  })

  it('takes the first font for a name it does not know', () => {
    expect(fontOf('nothing')).toBe(FONTS[0])
    expect(fontOf('slant').name).toBe('Slant')
    expect(drawText('a', 'nothing')).toBe(drawText('a', 'standard'))
  })
})

describe('the rules for two characters in one place', () => {
  const SMUSH = 128
  // Two letters whose edges meet: -L and R-.
  const pair = (left, right, rules) =>
    drawWith('ab', fontWith({ a: `-${left}`, b: `${right}-` }, SMUSH | rules))

  it('1: equal characters become one', () => {
    expect(pair('#', '#', 1)).toBe('-#-')
    expect(pair('#', '+', 1)).toBe('-#+-')
    expect(pair('#', '#', 2)).toBe('-##-')
  })

  it('2: a low line gives way to a stroke or bracket', () => {
    expect(pair('_', '|', 2)).toBe('-|-')
    expect(pair(')', '_', 2)).toBe('-)-')
    expect(pair('_', 'x', 2)).toBe('-_x-')
    expect(pair('x', '_', 2)).toBe('-x_-')
    expect(pair('_', '|', 4)).toBe('-_|-')
  })

  it('4: of two kinds of bracket, the later in | /\\ [] {} () <> stays', () => {
    expect(pair('|', '/', 4)).toBe('-/-')
    expect(pair('<', '(', 4)).toBe('-<-')
    expect(pair('[', '}', 4)).toBe('-}-')
    expect(pair('/', '\\', 4)).toBe('-/\\-')
    expect(pair('x', '(', 4)).toBe('-x(-')
    expect(pair('(', 'x', 4)).toBe('-(x-')
    expect(pair('|', '/', 8)).toBe('-|/-')
  })

  it('8: opposite brackets become an upright stroke', () => {
    expect(pair('[', ']', 8)).toBe('-|-')
    expect(pair(')', '(', 8)).toBe('-|-')
    expect(pair('{', '}', 8)).toBe('-|-')
    expect(pair('(', ']', 8)).toBe('-(]-')
    expect(pair('[', ']', 16)).toBe('-[]-')
  })

  it('16: slashes that meet become |, Y or X', () => {
    expect(pair('/', '\\', 16)).toBe('-|-')
    expect(pair('\\', '/', 16)).toBe('-Y-')
    expect(pair('>', '<', 16)).toBe('-X-')
    expect(pair('<', '>', 16)).toBe('-<>-')
  })

  it('32: two hard blanks become one, and a hard blank merges with nothing else', () => {
    expect(pair('$', '$', 32)).toBe('- -')
    expect(pair('$', '$', 1)).toBe('-  -')
    expect(pair('$', 'x', 63)).toBe('- x-')
    expect(pair('x', '$', 63)).toBe('-x -')
  })

  it('none: the later letter wins, but never a hard blank', () => {
    expect(pair('x', 'y', 0)).toBe('-y-')
    expect(pair('$', 'y', 0)).toBe('-y-')
    expect(pair('x', '$', 0)).toBe('-x-')
  })

  it('never merges a letter of a single column', () => {
    expect(drawWith('aa', fontWith({ a: '|' }, SMUSH | 1))).toBe('||')
    expect(drawWith('ab', fontWith({ a: '||', b: '|' }, SMUSH | 1))).toBe('|||')
  })

  it('lets a letter with empty columns in front start a line, or follow blanks', () => {
    expect(drawWith('a', fontWith({ a: '  x' }, 64))).toBe('x')
    expect(drawWith('ba', fontWith({ a: '  x', b: ' ' }, 64))).toBe('x')
    expect(drawWith('a', fontWith({ a: '  x' }, 0))).toBe('  x')
  })
})

describe('the fonts', () => {
  it('have a glyph of the right height for every character', () => {
    for (const font of FONTS) {
      expect(font.glyphs, font.id).toHaveLength(GLYPH_CODES.length)
      for (const glyph of font.glyphs) {
        const rows = glyph.split('\n')
        expect(rows, font.id).toHaveLength(font.height)
        expect(new Set(rows.map((row) => row.length)).size, font.id).toBe(1)
      }
    }
  })

  it('have names and ids of their own, and a credit', () => {
    expect(new Set(FONTS.map((font) => font.id)).size).toBe(FONTS.length)
    expect(new Set(FONTS.map((font) => font.name)).size).toBe(FONTS.length)
    for (const font of FONTS) expect(font.credit).toMatch(/ by /)
  })

  it('come with four layouts', () => {
    expect(LAYOUTS.map((layout) => layout.value)).toEqual(['font', 'smushed', 'fitted', 'full'])
  })
})

describe('unknownCharacters', () => {
  it('lists what the fonts cannot draw, each once', () => {
    expect(unknownCharacters('a\u{20ac}b\n\u{20ac}\u{e9}\r\n')).toEqual(['\u{20ac}', '\u{e9}'])
    expect(unknownCharacters('Stra\u{df}e 12!')).toEqual([])
  })
})
