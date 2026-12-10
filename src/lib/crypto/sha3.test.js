import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { utf8 } from '#lib/binary/bytes.js'
import { seededRandom } from './random.js'
import { toHex } from './hash.js'
import { SHA3_VARIANTS, sha3 } from './sha3.js'

const hex = (variant, text, size) => toHex(sha3(variant, utf8(text), size))

describe('sha3', () => {
  // FIPS 202 example values, and the well-known hashes of the empty message.
  it.each([
    ['sha3-224', '', '6b4e03423667dbb73b6e15454f0eb1abd4597f9a1b078e3f5b5a6bc7'],
    ['sha3-256', '', 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a'],
    ['sha3-256', 'abc', '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532'],
    [
      'sha3-384',
      'abc',
      'ec01498288516fc926459f58e2c6ad8df9b473cb0fc08c2596da7cf0e49be4b298d88cea927ac7f539f1edf228376d25',
    ],
    [
      'sha3-512',
      'abc',
      'b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0',
    ],
    ['shake128', '', '7f9c2ba4e88f827d616045507605853ed73b8093f6efbc88eb1a6eacfa66ef26'],
    [
      'shake256',
      '',
      '46b9dd2b0ba88d13233b3feb743eeb243fcd52ea62b81b82b50c27646ed5762fd75dc4ddd8c0f200cb05019d67b592f6fc821c49479ab48640292eacb3b7c4be',
    ],
    ['keccak-256', '', 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470'],
    ['keccak-256', 'abc', '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45'],
  ])('%s of "%s"', (variant, text, expected) => {
    expect(hex(variant, text)).toBe(expected)
  })

  it('agrees with another implementation for every length around the block sizes', () => {
    const random = seededRandom(7)
    const lengths = [...Array(300).keys(), 1000, 4095, 4096, 4097, 20000]
    for (const variant of ['sha3-224', 'sha3-256', 'sha3-384', 'sha3-512']) {
      for (const length of lengths) {
        const bytes = random.bytes(length)
        const expected = createHash(variant).update(bytes).digest('hex')
        expect(toHex(sha3(variant, bytes)), `${variant}, ${length} bytes`).toBe(expected)
      }
    }
  })

  it('gives as many bytes of SHAKE as are asked for', () => {
    const random = seededRandom(8)
    for (const variant of ['shake128', 'shake256']) {
      for (const size of [1, 16, 32, 64, 135, 136, 137, 168, 169, 500, 1024]) {
        const bytes = random.bytes(size * 3)
        const expected = createHash(variant, { outputLength: size }).update(bytes).digest('hex')
        expect(toHex(sha3(variant, bytes, size)), `${variant}, ${size} bytes`).toBe(expected)
      }
    }
  })

  it('keeps the fixed length of the functions that have one', () => {
    expect(sha3('sha3-256', utf8('abc'), 5)).toHaveLength(32)
    for (const [id, { size }] of Object.entries(SHA3_VARIANTS)) {
      expect(sha3(id, utf8('x'))).toHaveLength(size)
    }
  })
})
