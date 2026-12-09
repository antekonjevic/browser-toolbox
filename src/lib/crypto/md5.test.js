import { createHash, randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { utf8 } from '#lib/binary/bytes.js'
import { toHex } from './hash.js'
import { md5 } from './md5.js'

describe('md5', () => {
  // The test suite of RFC 1321, appendix A.5.
  it.each([
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      'd174ab98d277d9f5a5611c2c9f419d9f',
    ],
    [
      '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
      '57edf4a22be3c955ac49da2e2107b67a',
    ],
  ])('RFC 1321: %j', (text, digest) => {
    expect(toHex(md5(utf8(text)))).toBe(digest)
  })

  it('agrees with Node for every length around the block size', () => {
    for (const length of [55, 56, 57, 63, 64, 65, 119, 120, 121, 1000, 100_000]) {
      const bytes = randomBytes(length)
      expect(toHex(md5(bytes)), `length ${length}`).toBe(
        createHash('md5').update(bytes).digest('hex'),
      )
    }
  })
})
