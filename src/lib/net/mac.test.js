import { describe, expect, it } from 'vitest'
import { formatMac, macDigits, readMac } from './mac.js'

const BYTES = [0x00, 0x1a, 0x2b, 0x3c, 0x4d, 0x5e]

describe('MAC addresses', () => {
  it.each([
    '00:1A:2B:3C:4D:5E',
    '00-1a-2b-3c-4d-5e',
    '001a.2b3c.4d5e',
    '001A2B3C4D5E',
    ' 001a 2b3c 4d5e ',
    // Some systems leave out leading zeros.
    '0:1a:2b:3c:4d:5e',
  ])('reads %s', (text) => {
    expect(readMac(text)).toEqual(BYTES)
  })

  it.each([
    '',
    '00:1A:2B:3C:4D',
    '00:1A:2B:3C:4D:5E:6F',
    '00:1A:2B:3C:4D:ZZ',
    '001:1A:2B:3C:4D:5E',
    'hello',
  ])('refuses "%s"', (text) => {
    expect(() => readMac(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })

  it('gives the digits of the start of an address too', () => {
    expect(macDigits('00:1A:2B')).toBe('001a2b')
    expect(macDigits('001A2')).toBe('001a2')
    expect(macDigits('0:a')).toBe('000a')
    expect(macDigits('00:1G')).toBeNull()
    expect(macDigits('xyz')).toBeNull()
  })

  it('writes every form', () => {
    expect(formatMac(BYTES)).toBe('00:1a:2b:3c:4d:5e')
    expect(formatMac(BYTES, { style: 'hyphens', uppercase: true })).toBe('00-1A-2B-3C-4D-5E')
    expect(formatMac(BYTES, { style: 'dots' })).toBe('001a.2b3c.4d5e')
    expect(formatMac(BYTES, { style: 'none', uppercase: true })).toBe('001A2B3C4D5E')
  })
})
