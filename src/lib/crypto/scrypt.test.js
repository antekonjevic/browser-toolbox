import { scryptSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'
import { toHex } from './hash.js'
import { seededRandom } from './random.js'
import { SCRYPT_MOST_MEMORY, checkScrypt, scrypt } from './scrypt.js'

const run = async (password, salt, options) =>
  toHex(await scrypt(utf8(password), utf8(salt), options))

describe('scrypt', () => {
  // RFC 7914, section 12.
  it('gives the test vectors of the RFC', async () => {
    expect(await run('', '', { n: 16, r: 1, p: 1, size: 64 })).toBe(
      '77d6576238657b203b19ca42c18a0497f16b4844e3074ae8dfdffa3fede21442fcd0069ded0948f8326a753a0fc81f17e8d3e0fb2e0d3628cf35e20c38d18906',
    )
    expect(await run('password', 'NaCl', { n: 1024, r: 8, p: 16, size: 64 })).toBe(
      'fdbabe1c9d3472007856e7190d01e9fe7c6ad7cbc8237830e77376634b3731622eaf30d92e22a3886ff109279d9830dac727afb94a83ee6d8360cbdfa2cc0640',
    )
    expect(await run('pleaseletmein', 'SodiumChloride', { n: 16384, r: 8, p: 1, size: 64 })).toBe(
      '7023bdcb3afd7348461c06cd81fd38ebfda8fbba904f8e3ea9b543f6545da1f2d5432955613f0fcf62d49705242a9af9e61e85dc0d651e40dfcf017b45575887',
    )
  })

  it('agrees with another implementation for other parameters', async () => {
    const random = seededRandom(3)
    for (const [n, r, p, size] of [
      [2, 1, 1, 16],
      [4, 3, 2, 33],
      [64, 2, 3, 100],
      [256, 8, 1, 32],
      [4096, 5, 2, 48],
      [8192, 1, 4, 20],
    ]) {
      const password = random.bytes(random.int(40))
      const salt = random.bytes(random.int(40))
      const expected = scryptSync(password, salt, size, { N: n, r, p, maxmem: 2 ** 28 })
      const options = { n, r, p, size }
      expect(toHex(await scrypt(password, salt, options)), JSON.stringify(options)).toBe(
        expected.toString('hex'),
      )
    }
  })

  // Firefox's own PBKDF2 stops at 256 bytes; the first step of scrypt asks for 128 × r × p.
  it('gives long results, and takes an empty password with a salt', async () => {
    for (const [password, salt, n, r, p, size] of [
      ['password', 'salt', 16, 8, 1, 1024],
      ['', 'salt', 16, 2, 3, 257],
      ['password', '', 4, 1, 1, 31],
    ]) {
      const expected = scryptSync(password, salt, size, { N: n, r, p })
      expect(await run(password, salt, { n, r, p, size })).toBe(expected.toString('hex'))
    }
  })

  it('gives up when nobody waits for the result', async () => {
    let asked = 0
    const alive = () => ++asked < 2
    expect(await scrypt(utf8('p'), utf8('s'), { n: 16384, r: 1, p: 1, size: 16 }, alive)).toBeNull()
    expect(asked).toBe(2)
    // In the second half as well.
    asked = -8
    expect(await scrypt(utf8('p'), utf8('s'), { n: 16384, r: 1, p: 1, size: 16 }, alive)).toBeNull()
    expect(asked).toBe(2)
  })

  it.each([
    [{ n: 1000, r: 8, p: 1, size: 32 }, 'N must be a power of 2'],
    [{ n: 1, r: 8, p: 1, size: 32 }, 'N must be a power of 2'],
    [{ n: 16.5, r: 8, p: 1, size: 32 }, 'N must be a power of 2'],
    [{ n: 16, r: 0, p: 1, size: 32 }, 'r must be a whole number'],
    [{ n: 16, r: 8, p: 1.5, size: 32 }, 'p must be a whole number'],
    [{ n: 16, r: 8, p: 1, size: 0 }, 'The length must be a whole number'],
    [{ n: 16, r: 8, p: 65, size: 32 }, 'p can be 64 at most'],
    [{ n: 2 ** 20, r: 8, p: 1, size: 32 }, '1,024 MB of memory'],
    [{ n: 2, r: 2 ** 16, p: 64, size: 32 }, 'this page stops at 256 MB'],
    [{ n: 16, r: 8, p: 1, size: 1025 }, '1,024 bytes at most'],
  ])('refuses %o', async (options, message) => {
    expect(() => checkScrypt(options)).toThrow(ToolError)
    expect(() => checkScrypt(options)).toThrow(message)
    await expect(scrypt(utf8('p'), utf8('s'), options)).rejects.toThrow(message)
  })

  it('allows what just fits', () => {
    expect(128 * 8 * 2 ** 18).toBe(SCRYPT_MOST_MEMORY)
    expect(() => checkScrypt({ n: 2 ** 18, r: 8, p: 64, size: 64 })).not.toThrow()
    expect(() => checkScrypt({ n: 2 ** 19, r: 8, p: 1, size: 64 })).toThrow('512 MB of memory')
    expect(() => checkScrypt({ n: 2 ** 18, r: 9, p: 1, size: 64 })).toThrow('288 MB of memory')
  })
})
