import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { utf8 } from '#lib/binary/bytes.js'
import { crc32 } from './crc32.js'
import { toHex } from './hash.js'
import { md5 } from './md5.js'
import { seededRandom } from './random.js'
import { STREAM_HASHES, crc32Hasher, md5Hasher, sha256Hasher, sha512Hasher } from './stream-hash.js'

const byName = Object.fromEntries(STREAM_HASHES.map((hash) => [hash.id, hash.start]))
const reference = (id, bytes) =>
  id === 'crc32'
    ? crc32(bytes).toString(16).padStart(8, '0')
    : createHash(id).update(bytes).digest('hex')

describe('the hashes that take pieces', () => {
  it('give the well-known hashes of "abc"', () => {
    const of = (start) => toHex(start().update(utf8('abc')).digest())
    expect(of(md5Hasher)).toBe('900150983cd24fb0d6963f7d28e17f72')
    expect(of(byName.sha1)).toBe('a9993e364706816aba3e25717850c26c9cd0d89d')
    expect(of(sha256Hasher)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
    expect(of(sha512Hasher)).toBe(
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    )
    expect(of(crc32Hasher)).toBe('352441c2')
  })

  it.each(STREAM_HASHES)(
    '$name agrees with another implementation at every length',
    ({ id, start }) => {
      const random = seededRandom(11)
      for (const length of [...Array(300).keys(), 1000, 4096, 65537]) {
        const bytes = random.bytes(length)
        expect(toHex(start().update(bytes).digest()), `${length} bytes`).toBe(reference(id, bytes))
      }
    },
  )

  it.each(STREAM_HASHES)('$name gives the same however the input is cut', ({ id, start }) => {
    const random = seededRandom(12)
    const bytes = random.bytes(5000)
    const expected = reference(id, bytes)
    for (let round = 0; round < 60; round++) {
      const hasher = start()
      for (let at = 0; at < bytes.length;) {
        const size = random.int(round < 30 ? 200 : 2000)
        hasher.update(bytes.subarray(at, at + size))
        at += size
      }
      expect(toHex(hasher.digest())).toBe(expected)
    }
  })

  it('reads a piece that is a window on a larger buffer', () => {
    const whole = seededRandom(13).bytes(1000)
    const window = new Uint8Array(whole.buffer, 100, 300)
    expect(toHex(sha256Hasher().update(window).digest())).toBe(reference('sha256', window))
  })

  it('agrees with the MD5 that takes everything at once', () => {
    const bytes = seededRandom(14).bytes(777)
    expect(md5Hasher().update(bytes).digest()).toEqual(md5(bytes))
  })

  it('names every hash', () => {
    expect(STREAM_HASHES.map((hash) => hash.name)).toEqual([
      'MD5',
      'SHA-1',
      'SHA-256',
      'SHA-512',
      'CRC-32',
    ])
  })
})
