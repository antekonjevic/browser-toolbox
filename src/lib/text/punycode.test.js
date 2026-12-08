import { describe, expect, it } from 'vitest'
import { decodePunycode, domainToAscii, domainToUnicode, encodePunycode } from './punycode.js'
import { ToolError } from '#toolkit/tool-error.js'

// Expected values from Python's punycode and idna codecs. Two are RFC 3492's
// own samples: (B) Chinese and (D) Czech.
const vectors = [
  ['münchen', 'mnchen-3ya'],
  ['bücher', 'bcher-kva'],
  ['例え', 'r8jz45g'],
  ['ü', 'tda'],
  ['bahnhof-straße', 'bahnhof-strae-mdb'],
  ['他们为什么不说中文', 'ihqwcrb4cv8a8dqg056pqjye'],
  ['pročprostěnemluvíčesky', 'proprostnemluvesky-uyb24dma41a'],
  ['😀', 'e28h'],
  ['abc', 'abc-'],
]
const domains = [
  ['münchen.de', 'xn--mnchen-3ya.de'],
  ['bücher.example', 'xn--bcher-kva.example'],
  ['例え.テスト', 'xn--r8jz45g.xn--zckzah'],
  ['example.com', 'example.com'],
]

describe('Punycode', () => {
  it.each(vectors)('%s ↔ %s', (unicode, ascii) => {
    expect(encodePunycode(unicode)).toBe(ascii)
    expect(decodePunycode(ascii)).toBe(unicode)
  })

  it.each(['mnchen-3y!', 'mnchen-3', 'ü-tda', '99999a'])('rejects %j', (text) => {
    expect(() => decodePunycode(text)).toThrow(ToolError)
  })

  it('reads uppercase digits', () => {
    expect(decodePunycode('MNCHEN-3YA')).toBe('MüNCHEN')
  })
})

describe('domains', () => {
  it.each(domains)('%s ↔ %s', (unicode, ascii) => {
    expect(domainToAscii(unicode)).toBe(ascii)
    expect(domainToUnicode(ascii)).toBe(unicode)
  })

  it('lowercases, normalizes and accepts other full stops', () => {
    expect(domainToAscii(' MÜNCHEN。DE ')).toBe('xn--mnchen-3ya.de')
    expect(domainToAscii('mu\u0308nchen.de')).toBe('xn--mnchen-3ya.de')
    expect(domainToUnicode('XN--MNCHEN-3YA.DE')).toBe('münchen.de')
  })
})
