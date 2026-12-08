import { describe, expect, it } from 'vitest'
import { base64ToBytes, bytesToBase64, decodeText, encodeText } from './base64.js'
import { ToolError } from '#toolkit/tool-error.js'

// RFC 4648, section 10.
const vectors = [
  ['', ''],
  ['f', 'Zg=='],
  ['fo', 'Zm8='],
  ['foo', 'Zm9v'],
  ['foob', 'Zm9vYg=='],
  ['fooba', 'Zm9vYmE='],
  ['foobar', 'Zm9vYmFy'],
]

describe('RFC 4648 test vectors', () => {
  it.each(vectors)('%j ↔ %j', (text, base64) => {
    expect(encodeText(text)).toBe(base64)
    expect(decodeText(base64)).toBe(text)
  })
})

describe('URL-safe form', () => {
  const bytes = Uint8Array.from([0xfb, 0xff, 0xbf])
  it('uses - and _ and no padding', () => {
    expect(bytesToBase64(bytes)).toBe('+/+/')
    expect(bytesToBase64(bytes, { urlSafe: true })).toBe('-_-_')
    expect(encodeText('f', { urlSafe: true })).toBe('Zg')
  })

  it('decodes either form, with or without padding', () => {
    expect(base64ToBytes('-_-_')).toEqual(bytes)
    expect(base64ToBytes('+/+/')).toEqual(bytes)
    expect(decodeText('Zg')).toBe('f')
    expect(decodeText('Zm8')).toBe('fo')
  })
})

describe('text', () => {
  it('encodes text as UTF-8', () => {
    expect(encodeText('café')).toBe('Y2Fmw6k=')
    expect(decodeText('8J+RjQ==')).toBe('👍')
  })

  it('handles input larger than one chunk', () => {
    const text = 'abc'.repeat(50000)
    expect(decodeText(encodeText(text))).toBe(text)
  })

  it('ignores whitespace and line breaks', () => {
    expect(decodeText(' Zm9v\nYmFy \r\n')).toBe('foobar')
  })
})

describe('invalid input', () => {
  it.each(['Zm9v!', 'Zg=a', 'Zg===', 'é'])('rejects characters in %j', (text) => {
    expect(() => decodeText(text)).toThrow(ToolError)
    expect(() => decodeText(text)).toThrow(/may only contain/)
  })

  it('rejects a length that cannot be Base64', () => {
    expect(() => decodeText('Zm9vY')).toThrow(/characters are missing/)
  })

  it('rejects bytes that are not UTF-8 text', () => {
    expect(() => decodeText('/w==')).toThrow(/not valid UTF-8/)
  })
})
