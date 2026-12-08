import { describe, expect, it } from 'vitest'
import { randomFromBytes, seededRandom } from './random.js'
import { uuidV4, uuidV7 } from './uuid.js'

const zeros = randomFromBytes(() => {})
const ones = randomFromBytes((bytes) => bytes.fill(0xff))

describe('uuidV4', () => {
  it('sets the version and variant bits', () => {
    expect(uuidV4(zeros)).toBe('00000000-0000-4000-8000-000000000000')
    expect(uuidV4(ones)).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff')
  })

  it('is random', () => {
    const random = seededRandom(1)
    expect(uuidV4(random)).not.toBe(uuidV4(random))
  })
})

describe('uuidV7', () => {
  it('starts with the time in milliseconds (RFC 9562, appendix A.6)', () => {
    const now = new Date(0x017f22e279b0)
    expect(uuidV7(zeros, now)).toBe('017f22e2-79b0-7000-8000-000000000000')
    expect(uuidV7(ones, now)).toBe('017f22e2-79b0-7fff-bfff-ffffffffffff')
  })

  it('sorts by time', () => {
    const random = seededRandom(1)
    const earlier = uuidV7(random, new Date('2026-01-01T00:00:00Z'))
    const later = uuidV7(random, new Date('2026-01-01T00:00:00.001Z'))
    expect(earlier < later).toBe(true)
  })
})
