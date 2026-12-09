import { describe, expect, it } from 'vitest'
import { parseBytes, utf8 } from '#lib/binary/bytes.js'
import { digestText, formatDigest, hashTool, hmac, toHex } from './hash.js'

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

describe('formatDigest and hashTool', () => {
  it('writes a digest as hex or Base64', async () => {
    expect(formatDigest(Uint8Array.from([0, 15, 255]), 'hex')).toBe('000fff')
    expect(formatDigest(Uint8Array.from([0, 15, 255]), 'base64')).toBe('AA//')
    // FIPS 180-1: SHA-1 of "abc".
    expect(await hashTool('SHA-1')('abc', { format: 'hex' })).toBe(
      'a9993e364706816aba3e25717850c26c9cd0d89d',
    )
  })
})

describe('hmac', () => {
  const hex = (text) => parseBytes(text, 16)
  const repeat = (byte, count) => new Uint8Array(count).fill(byte)

  // RFC 4231, test cases 1 to 4, 6 and 7.
  it.each([
    [
      'case 1',
      repeat(0x0b, 20),
      utf8('Hi There'),
      'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
      '87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854',
    ],
    [
      'case 2',
      utf8('Jefe'),
      utf8('what do ya want for nothing?'),
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
      '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737',
    ],
    [
      'case 3',
      repeat(0xaa, 20),
      repeat(0xdd, 50),
      '773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe',
      'fa73b0089d56a284efb0f0756c890be9b1b5dbdd8ee81a3655f83e33b2279d39bf3e848279a722c806b485a47e67c807b946a337bee8942674278859e13292fb',
    ],
    [
      'case 4',
      hex('0102030405060708090a0b0c0d0e0f10111213141516171819'),
      repeat(0xcd, 50),
      '82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b',
      'b0ba465637458c6990e5a8c5f61d4af7e576d97ff94b872de76f8050361ee3dba91ca5c11aa25eb4d679275cc5788063a5f19741120c4f2de2adebeb10a298dd',
    ],
    [
      'case 6',
      repeat(0xaa, 131),
      utf8('Test Using Larger Than Block-Size Key - Hash Key First'),
      '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54',
      '80b24263c7c1a3ebb71493c1dd7be8b49b46d1f41b4aeec1121b013783f8f3526b56d037e05f2598bd0fd2215d6a1e5295e64f73f63f0aec8b915a985d786598',
    ],
    [
      'case 7',
      repeat(0xaa, 131),
      utf8(
        'This is a test using a larger than block-size key and a larger than block-size data. The key needs to be hashed before being used by the HMAC algorithm.',
      ),
      '9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2',
      'e37b6a775dc87dbaa4dfa9f96e5e3ffddebd71f8867289865df5a32d20cdc944b6022cac3c4982b10d5eeb55c3e4de15134676fb6de0446065c97440fa8c6a58',
    ],
  ])('RFC 4231 %s', async (_, key, data, sha256, sha512) => {
    expect(toHex(await hmac('SHA-256', key, data))).toBe(sha256)
    expect(toHex(await hmac('SHA-512', key, data))).toBe(sha512)
  })

  // RFC 2202, test case 2.
  it('signs with SHA-1', async () => {
    expect(toHex(await hmac('SHA-1', utf8('Jefe'), utf8('what do ya want for nothing?')))).toBe(
      'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79',
    )
  })

  it('asks for a key', async () => {
    await expect(hmac('SHA-256', new Uint8Array(), utf8('x'))).rejects.toThrow(
      'Enter the secret key.',
    )
  })
})
