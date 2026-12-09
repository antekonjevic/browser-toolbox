import { crc32 as zlibCrc32 } from 'node:zlib'
import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { utf8 } from '#lib/binary/bytes.js'
import { crc32 } from './crc32.js'

describe('crc32', () => {
  it.each([
    ['', 0x00000000],
    ['a', 0xe8b7be43],
    // The standard check value for CRC-32.
    ['123456789', 0xcbf43926],
    ['The quick brown fox jumps over the lazy dog', 0x414fa339],
  ])('%j', (text, checksum) => {
    expect(crc32(utf8(text))).toBe(checksum)
  })

  it('agrees with zlib', () => {
    const bytes = randomBytes(10_000)
    expect(crc32(bytes)).toBe(zlibCrc32(bytes))
  })
})
