import { describe, expect, it } from 'vitest'
import { challengeFor } from './tool.js'

describe('challengeFor', () => {
  // RFC 7636, appendix B.
  it('gives the challenge of the RFC example', async () => {
    expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    )
  })
})
