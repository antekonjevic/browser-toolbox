import { describe, expect, it } from 'vitest'
import { digestText, toHex } from './hash.js'

describe('digestText', () => {
  // NIST FIPS 180-2 examples.
  it('hashes "abc" with SHA-256', async () => {
    expect(toHex(await digestText('SHA-256', 'abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('hashes the 448-bit message with SHA-256', async () => {
    expect(
      toHex(
        await digestText('SHA-256', 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
      ),
    ).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
  })

  it('hashes empty text', async () => {
    expect(toHex(await digestText('SHA-256', ''))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    )
  })
})

describe('toHex', () => {
  it('writes two lowercase digits per byte', () => {
    expect(toHex(Uint8Array.from([0, 15, 255]))).toBe('000fff')
  })
})
