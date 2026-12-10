import { describe, expect, it } from 'vitest'
import { decodeQuotedPrintable, encodeQuotedPrintable } from './quoted-printable.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('encodeQuotedPrintable', () => {
  it('encodes bytes beyond ASCII, "=" and trailing spaces', () => {
    expect(encodeQuotedPrintable('Café = 1€')).toBe('Caf=C3=A9 =3D 1=E2=82=AC')
    expect(encodeQuotedPrintable('ends with space \nnext\t')).toBe('ends with space=20\nnext=09')
  })

  it('keeps every line within 76 characters with soft breaks', () => {
    const encoded = encodeQuotedPrintable(`${'a'.repeat(100)}\n${'é'.repeat(30)}`)
    for (const line of encoded.split('\n')) expect(line.length).toBeLessThanOrEqual(76)
    expect(encoded.split('\n')[0]).toBe(`${'a'.repeat(75)}=`)
    expect(decodeQuotedPrintable(encoded)).toBe(`${'a'.repeat(100)}\n${'é'.repeat(30)}`)
  })

  it('uses the full 76 characters on a last line', () => {
    expect(encodeQuotedPrintable('b'.repeat(76))).toBe('b'.repeat(76))
  })
})

describe('decodeQuotedPrintable', () => {
  it('reads bytes, soft breaks and lowercase hex', () => {
    expect(decodeQuotedPrintable('Caf=c3=a9 =\r\nau lait')).toBe('Café au lait')
  })

  it('keeps a stray "=" and drops trailing whitespace', () => {
    expect(decodeQuotedPrintable('1 =Z 2   \nx')).toBe('1 =Z 2\nx')
  })

  it('drops spaces and tabs before every kind of line end, and keeps the others', () => {
    expect(decodeQuotedPrintable('a \t\r\nb  c\t \nd \t')).toBe('a\r\nb  c\nd')
    // A carriage return alone is no line end.
    expect(decodeQuotedPrintable('a \rb')).toBe('a \rb')
    // Before a soft line break the spaces belong to the text.
    expect(decodeQuotedPrintable('a  =\nb')).toBe('a  b')
  })

  it('stays fast on a very long run of spaces', () => {
    const start = performance.now()
    expect(decodeQuotedPrintable(`${' '.repeat(100_000)}x`)).toHaveLength(100_001)
    expect(decodeQuotedPrintable(`${' \t'.repeat(50_000)}=`)).toBe(`${' \t'.repeat(50_000)}=`)
    expect(performance.now() - start).toBeLessThan(1000)
  })

  it('rejects bytes that are not UTF-8', () => {
    expect(() => decodeQuotedPrintable('=FF')).toThrow(ToolError)
  })
})
