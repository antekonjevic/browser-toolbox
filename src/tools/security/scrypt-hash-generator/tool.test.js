import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { defaultValues } from '#toolkit/fields.js'
import { options, run } from './tool.js'

const defaults = defaultValues(options)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

describe('the scrypt hash generator while someone types', () => {
  it('gives up a hash that is under way when a newer one is asked for', async () => {
    // A slow run that has started its work, then a quick one.
    const slow = run('first', { ...defaults, cost: '17', salt: 'salt' }, seededRandom(1))
    await wait(300)
    const quick = run('second', { ...defaults, cost: '10', salt: 'salt' }, seededRandom(1))
    expect(await slow).toBe('')
    expect(await quick).toMatch(/^\$scrypt\$ln=10,r=8,p=1\$c2FsdA\$[A-Za-z0-9+/]{43}$/)
  })

  it('does not start a hash that is overtaken before its turn', async () => {
    const first = run('a', { ...defaults, cost: '10', salt: 'salt' }, seededRandom(1))
    const second = run('ab', { ...defaults, cost: '10', salt: 'salt' }, seededRandom(1))
    expect(await first).toBe('')
    expect(await second).toMatch(/^\$scrypt\$ln=10/)
  })
})
