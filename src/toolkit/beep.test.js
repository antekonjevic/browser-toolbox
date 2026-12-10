import { describe, expect, it, vi } from 'vitest'
import { createBeeper } from './beep.js'

/** The parts of the browser's sound system a beep touches. */
function fakeSound(state = 'running') {
  const tones = []
  const made = []
  class Context {
    constructor() {
      this.state = state
      this.currentTime = 10
      this.destination = { name: 'speakers' }
      this.resume = vi.fn()
      this.close = vi.fn()
      made.push(this)
    }
    createOscillator() {
      const tone = { frequency: {}, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
      tones.push(tone)
      return tone
    }
    createGain() {
      return {
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      }
    }
  }
  return { Context, tones, made }
}

describe('createBeeper', () => {
  it('plays three tones, one after the other, once it was primed', () => {
    const { Context, tones, made } = fakeSound()
    const beeper = createBeeper(Context)
    beeper.play()
    expect(made).toHaveLength(0)
    beeper.prime()
    beeper.prime()
    expect(made).toHaveLength(1)
    expect(made[0].resume).not.toHaveBeenCalled()
    beeper.play()
    expect(tones).toHaveLength(3)
    expect(tones.map((tone) => tone.start.mock.calls[0][0])).toEqual([10, 10.4, 10.8])
    expect(tones[0].frequency.value).toBe(880)
    expect(tones[0].stop).toHaveBeenCalledWith(10.32)
    beeper.play(1)
    expect(tones).toHaveLength(4)
  })

  it('wakes a sound system the browser put to sleep', () => {
    const { Context, made } = fakeSound('suspended')
    createBeeper(Context).prime()
    expect(made[0].resume).toHaveBeenCalledOnce()
  })

  it('lets go of the sound system when it is closed', () => {
    const { Context, tones, made } = fakeSound()
    const beeper = createBeeper(Context)
    beeper.close()
    beeper.prime()
    beeper.close()
    expect(made[0].close).toHaveBeenCalledOnce()
    beeper.play()
    expect(tones).toHaveLength(0)
  })

  it('does nothing where there is no sound', () => {
    const beeper = createBeeper(undefined)
    beeper.prime()
    beeper.play()
    beeper.close()
    expect(createBeeper()).toHaveProperty('play')
  })
})
