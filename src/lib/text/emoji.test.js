import { describe, expect, it } from 'vitest'
import { EMOJI_COUNT, EMOJI_VERSION } from './emoji-data.js'
import {
  SKIN_TONES,
  allEmoji,
  emojiFacts,
  emojiGroups,
  emojiText,
  findEmoji,
  tonedCodes,
} from './emoji.js'

const named = (name) => allEmoji().find((emoji) => emoji.name === name)
const hex = (codes) => codes.map((code) => code.toString(16)).join(' ')
const names = (found) => found.map((emoji) => emoji.name)

describe('allEmoji', () => {
  it('reads the whole list once', () => {
    expect(allEmoji()).toHaveLength(EMOJI_COUNT)
    expect(allEmoji()).toBe(allEmoji())
    expect(EMOJI_VERSION).toMatch(/^\d+\.\d$/)
  })

  it('gives each emoji its code points, name and group', () => {
    expect(allEmoji()[0]).toMatchObject({
      codes: [0x1f600],
      name: 'grinning face',
      group: 'Smileys & Emotion',
      tones: 0,
    })
    expect(hex(named('red heart').codes)).toBe('2764 fe0f')
    expect(hex(named('keycap: *').codes)).toBe('2a fe0f 20e3')
    expect(named('flag: Croatia')).toMatchObject({ codes: [0x1f1ed, 0x1f1f7], group: 'Flags' })
    expect(named('thumbs up').tones).toBe(1)
    expect(named('people holding hands').tones).toBe(2)
  })

  it('has no emoji twice', () => {
    const texts = allEmoji().map((emoji) => emojiText(emoji))
    expect(new Set(texts).size).toBe(texts.length)
  })

  it('names the nine groups in order', () => {
    expect(emojiGroups()).toEqual([
      'Smileys & Emotion',
      'People & Body',
      'Animals & Nature',
      'Food & Drink',
      'Travel & Places',
      'Activities',
      'Objects',
      'Symbols',
      'Flags',
    ])
  })
})

describe('skin tones', () => {
  it('puts the tone after the first code point', () => {
    expect(hex(tonedCodes(named('thumbs up'), 3))).toBe('1f44d 1f3fd')
    expect(hex(tonedCodes(named('woman dancing'), 1))).toBe('1f483 1f3fb')
    expect(hex(tonedCodes(named('man running'), 5))).toBe('1f3c3 1f3ff 200d 2642 fe0f')
  })

  it('lets the tone take the place of a variation mark', () => {
    expect(hex(named('index pointing up').codes)).toBe('261d fe0f')
    expect(hex(tonedCodes(named('index pointing up'), 2))).toBe('261d 1f3fc')
    expect(hex(tonedCodes(named('man detective'), 4))).toBe('1f575 1f3fe 200d 2642 fe0f')
  })

  it('gives two people the same tone', () => {
    expect(hex(tonedCodes(named('people holding hands'), 2))).toBe(
      '1f9d1 1f3fc 200d 1f91d 200d 1f9d1 1f3fc',
    )
    expect(hex(tonedCodes(named('kiss: woman, man'), 5))).toBe(
      '1f469 1f3ff 200d 2764 fe0f 200d 1f48b 200d 1f468 1f3ff',
    )
  })

  it('leaves an emoji that takes none, and tone 0', () => {
    const heart = named('red heart')
    expect(tonedCodes(heart, 3)).toBe(heart.codes)
    expect(tonedCodes(named('thumbs up'), 0)).toBe(named('thumbs up').codes)
    expect(emojiText(named('thumbs up'))).toBe('\u{1f44d}')
    expect(emojiText(named('thumbs up'), 3)).toBe('\u{1f44d}\u{1f3fd}')
  })

  it('offers none and the five tones', () => {
    expect(SKIN_TONES.map((tone) => tone.value)).toEqual(['0', '1', '2', '3', '4', '5'])
    expect(SKIN_TONES[2].label).toBe('Medium-light')
  })
})

describe('findEmoji', () => {
  it('finds everything for an empty query, or everything in a group', () => {
    expect(findEmoji('  ')).toHaveLength(EMOJI_COUNT)
    expect(findEmoji('', 'Activities').every((emoji) => emoji.group === 'Activities')).toBe(true)
    expect(findEmoji('', 'Activities').length).toBeGreaterThan(50)
  })

  it('finds the words of a name by how they start', () => {
    expect(names(findEmoji('thumbs up'))).toEqual(['thumbs up'])
    expect(names(findEmoji('UP thumb'))).toEqual(['thumbs up'])
    expect(names(findEmoji('cat'))).toContain('grinning cat')
    expect(names(findEmoji('cat'))).not.toContain('location pin')
    expect(names(findEmoji('croat'))).toEqual(['flag: Croatia'])
    expect(findEmoji('zzzz')).toEqual([])
    expect(findEmoji('?!')).toEqual([])
  })

  it('reads names without their accents', () => {
    expect(names(findEmoji('pinata'))).toEqual(['pi\u{f1}ata'])
    expect(names(findEmoji('Cura\u{e7}ao'))).toEqual(['flag: Cura\u{e7}ao'])
  })

  it('keeps to a group', () => {
    expect(names(findEmoji('heart', 'Activities'))).toEqual(['heart suit'])
    expect(findEmoji('heart').length).toBeGreaterThan(20)
  })

  it('finds an emoji by a code point', () => {
    expect(names(findEmoji('1F600'))).toEqual(['grinning face'])
    expect(names(findEmoji('u+1f44d'))).toEqual(['thumbs up'])
    expect(names(findEmoji('U+1F1ED U+1F1F7'))).toEqual(['flag: Croatia'])
  })

  it('finds an emoji that was pasted, whatever its skin tone', () => {
    expect(names(findEmoji('\u{1f44d}\u{1f3fd}'))).toEqual(['thumbs up'])
    expect(names(findEmoji(' \u{2764} '))).toEqual(['red heart'])
    expect(names(findEmoji('\u{2764}\u{fe0f}'))).toEqual(['red heart'])
    expect(findEmoji('\u{1f44d}', 'Flags')).toEqual([])
  })
})

describe('emojiFacts', () => {
  it('writes an emoji the ways code does', () => {
    expect(emojiFacts(named('thumbs up'), 3)).toEqual({
      text: '\u{1f44d}\u{1f3fd}',
      name: 'thumbs up: medium skin tone',
      group: 'People & Body',
      codePoints: 'U+1F44D U+1F3FD',
      html: '&#x1F44D;&#x1F3FD;',
      js: '\\u{1F44D}\\u{1F3FD}',
      css: '\\1F44D\\1F3FD',
      units: 4,
      bytes: 8,
    })
  })

  it('keeps the plain name without a tone', () => {
    expect(emojiFacts(named('thumbs up')).name).toBe('thumbs up')
    expect(emojiFacts(named('red heart'), 2)).toMatchObject({
      name: 'red heart',
      codePoints: 'U+2764 U+FE0F',
      units: 2,
      bytes: 6,
    })
    expect(emojiFacts(named('keycap: 1')).codePoints).toBe('U+0031 U+FE0F U+20E3')
  })
})
