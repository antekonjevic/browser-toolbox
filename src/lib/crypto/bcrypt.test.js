import { describe, expect, it } from 'vitest'
import { bcryptHash, bcryptVerify, readBcryptHash } from './bcrypt.js'
import { seededRandom } from './random.js'

// From the test vectors of the OpenBSD implementation ($2a$ hashes).
const OPENBSD = [
  ['', '$2a$06$DCq7YPn5Rq63x1Lad4cll.TV4S6ytwfsfvkgY8jIucDrjc8deX1s.'],
  ['a', '$2a$06$m0CrhHm10qJ3lXRY.5zDGO3rS2KdeeWLuGmsfGlMfOxih58VYVfxe'],
  ['abc', '$2a$06$If6bvum7DFjUnE9p2uDeDu0YHzrHM6tf.iqN8.yx.jNN1ILEf7h0i'],
  ['abcdefghijklmnopqrstuvwxyz', '$2a$06$.rCVZVOThsIa97pEDOxvGuRRgzG64bvtJ0938xuqzv18d3ZpQhstC'],
  [
    '~!@#$%^&*()      ~!@#$%^&*()PNBFRD',
    '$2a$06$fPIsBO8qRqkjj273rfaOI.HtSV9jLDpTbZn782DC6/t7qT67P6FfO',
  ],
]

describe('bcryptVerify', () => {
  it.each(OPENBSD)('accepts the OpenBSD vector for %j', async (password, hash) => {
    expect(await bcryptVerify(password, hash)).toEqual({ match: true, version: '2a', cost: 6 })
  })

  it('rejects another password', async () => {
    expect((await bcryptVerify('abd', OPENBSD[2][1])).match).toBe(false)
    expect((await bcryptVerify('abc', `  ${OPENBSD[2][1]}\n`)).match).toBe(true)
  })

  it('explains what is not a hash', async () => {
    await expect(bcryptVerify('abc', 'not a hash')).rejects.toThrow('This is not a bcrypt hash.')
    await expect(bcryptVerify('abc', OPENBSD[2][1].replace('$06$', '$03$'))).rejects.toThrow(
      'A bcrypt cost is from 4 to 31; this hash says 3.',
    )
    await expect(bcryptVerify('x'.repeat(73), OPENBSD[2][1])).rejects.toThrow('this one has 73')
  })
})

describe('bcryptHash', () => {
  it('makes a $2b$ hash that verifies, with the salt from the random source', async () => {
    const hash = await bcryptHash('correct horse', 4, seededRandom(1))
    expect(hash).toMatch(/^\$2b\$04\$[./A-Za-z0-9]{53}$/)
    expect(hash).toBe(await bcryptHash('correct horse', 4, seededRandom(1)))
    expect(hash).not.toBe(await bcryptHash('correct horse', 4, seededRandom(2)))
    expect(await bcryptVerify('correct horse', hash)).toEqual({
      match: true,
      version: '2b',
      cost: 4,
    })
    expect((await bcryptVerify('Correct horse', hash)).match).toBe(false)
  })

  it('counts the 72-byte limit in bytes, not characters', async () => {
    expect(await bcryptHash('é'.repeat(36), 4, seededRandom(1))).toMatch(/^\$2b\$04\$/)
    await expect(bcryptHash('é'.repeat(37), 4, seededRandom(1))).rejects.toThrow('this one has 74')
  })
})

describe('readBcryptHash', () => {
  it('reads the version and cost', () => {
    expect(readBcryptHash(OPENBSD[0][1])).toEqual({ hash: OPENBSD[0][1], version: '2a', cost: 6 })
  })
})
