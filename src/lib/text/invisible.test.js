import { describe, expect, it } from 'vitest'
import {
  CONTROL,
  DIRECTION_MARK,
  SPECIAL_SPACE,
  codePointName,
  invisibleName,
  isSpecialSpace,
  removeZeroWidth,
} from './invisible.js'

const char = (...codes) => String.fromCodePoint(...codes)
const ZWJ = char(0x200d)
const FLAG = char(0x1f3f4)
// The tag characters that spell "gbeng" and end the flag of England.
const ENGLAND = char(0xe0067, 0xe0062, 0xe0065, 0xe006e, 0xe0067, 0xe007f)

describe('invisibleName', () => {
  it('names special spaces, zero-width characters and direction marks', () => {
    expect(invisibleName(char(0xa0))).toBe('No-break space')
    expect(invisibleName(char(0x200b))).toBe('Zero-width space')
    expect(invisibleName(char(0x202e))).toBe('Right-to-left override')
    expect(invisibleName(char(0xfeff))).toBe('Byte order mark')
  })

  it('names control and tag characters by their kind', () => {
    expect(invisibleName(char(0x7))).toBe('Control character')
    expect(invisibleName(char(0x9b))).toBe('Control character')
    expect(invisibleName(char(0xe0041))).toBe('Tag character')
    expect(invisibleName(char(0xe0001))).toBe('Tag character')
  })

  it('has no name for what can be seen, or for the usual whitespace', () => {
    for (const visible of ['a', ' ', '\t', '\n', '\r', 'é', '👍', '·']) {
      expect(invisibleName(visible)).toBeUndefined()
    }
  })
})

describe('isSpecialSpace', () => {
  it('tells spaces with a width from characters without one', () => {
    expect(isSpecialSpace(char(0xa0))).toBe(true)
    expect(isSpecialSpace(char(0x3000))).toBe(true)
    expect(isSpecialSpace(char(0x200b))).toBe(false)
    expect(isSpecialSpace(' ')).toBe(false)
  })
})

describe('codePointName', () => {
  it('writes a code point the way Unicode does', () => {
    expect(codePointName(0xa0)).toBe('U+00A0')
    expect(codePointName(0x200b)).toBe('U+200B')
    expect(codePointName(0x1f44d)).toBe('U+1F44D')
  })
})

describe('the patterns', () => {
  it('match every character of their kind in a text', () => {
    const count = (pattern, text) => text.match(pattern)?.length ?? 0
    expect(count(SPECIAL_SPACE, `a${char(0xa0)}b${char(0x2003)}c d`)).toBe(2)
    expect(count(DIRECTION_MARK, `a${char(0x200e)}b${char(0x202e)}`)).toBe(2)
    expect(count(CONTROL, `a${char(0x0)}b${char(0x1b)}\t\n\r`)).toBe(2)
  })
})

describe('removeZeroWidth', () => {
  it('removes zero-width characters between letters', () => {
    const text = `ze${char(0x200b)}ro${char(0xad)} wi${ZWJ}dth${char(0xfeff)}${char(0x2060)}`
    expect(removeZeroWidth(text)).toBe('zero width')
  })

  it('keeps the joiners inside an emoji, also after a skin tone or a variation selector', () => {
    const coder = `👩${ZWJ}💻`
    const toned = `👩${char(0x1f3fd)}${ZWJ}💻`
    const heart = `❤${char(0xfe0f)}${ZWJ}🔥`
    for (const emoji of [coder, toned, heart]) expect(removeZeroWidth(emoji)).toBe(emoji)
    expect(removeZeroWidth(coder, false)).toBe('👩💻')
  })

  it('removes a joiner that only one side of is an emoji', () => {
    expect(removeZeroWidth(`👩${ZWJ}a`)).toBe('👩a')
    expect(removeZeroWidth(`a${ZWJ}💻`)).toBe('a💻')
    expect(removeZeroWidth(`${ZWJ}💻`)).toBe('💻')
  })

  it('keeps the tags of a flag and removes tags that hide text', () => {
    expect(removeZeroWidth(`${FLAG}${ENGLAND}`)).toBe(`${FLAG}${ENGLAND}`)
    expect(removeZeroWidth(`${FLAG}${ENGLAND}`, false)).toBe(FLAG)
    expect(removeZeroWidth(`hi${char(0xe0001, 0xe0068, 0xe0069)}!`)).toBe('hi!')
  })
})
