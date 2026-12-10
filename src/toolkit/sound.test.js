import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '../../tests/fake-audio.js'
import { createSound, playBuffer, startTone, toBuffer, volumeGain } from './sound.js'

afterEach(() => vi.unstubAllGlobals())

describe('createSound', () => {
  it('opens one way to the speakers, with a volume in between', () => {
    const { Context, made } = fakeAudio()
    const sound = createSound(Context)
    expect(made).toHaveLength(0)
    const first = sound.open()
    const again = sound.open()
    expect(made).toHaveLength(1)
    expect(again).toEqual(first)
    expect(first.context).toBe(made[0])
    expect(first.output.kind).toBe('gain')
    expect(first.output.to).toEqual([made[0].destination])
    expect(first.output.gain.value).toBe(1)
    expect(made[0].resumed).toBe(0)
  })

  it('wakes a sound system the browser put to sleep', () => {
    const { Context, made } = fakeAudio({ state: 'suspended' })
    createSound(Context).open()
    expect(made[0].resumed).toBe(1)
  })

  it('keeps a volume that was set before there was sound, and glides to a new one', () => {
    const { Context, made } = fakeAudio()
    const sound = createSound(Context)
    sound.setVolume(0.25)
    const { output } = sound.open()
    expect(output.gain.value).toBe(0.25)
    made[0].currentTime = 3
    sound.setVolume(0.5)
    expect(output.gain.calls).toEqual([['setTargetAtTime', 0.5, 3, 0.015]])
  })

  it('lets go of the sound system when it is closed, and opens a new one after', () => {
    const { Context, made } = fakeAudio()
    const sound = createSound(Context)
    sound.close()
    sound.open()
    sound.close()
    expect(made[0].closed).toBe(true)
    sound.setVolume(0.1)
    expect(sound.open().context).toBe(made[1])
    expect(made[1].all('gain')[0].gain.value).toBe(0.1)
  })

  it('tells a phone that the page is there to play, so that the silent switch does not mute it', () => {
    const { Context } = fakeAudio()
    const audioSession = { type: 'auto' }
    vi.stubGlobal('navigator', { audioSession })
    createSound(Context).open()
    expect(audioSession.type).toBe('playback')
  })

  it('does nothing where the browser has no sound for pages', () => {
    const sound = createSound(undefined)
    expect(sound.open()).toBeNull()
    sound.setVolume(0.5)
    sound.close()
    // Node has no sound system either: that is what a page gets while it is built.
    expect(createSound().open()).toBeNull()
  })
})

describe('volumeGain', () => {
  it('squares the share, so that the slider feels even', () => {
    expect(volumeGain(0)).toBe(0)
    expect(volumeGain(50)).toBe(0.25)
    expect(volumeGain(100)).toBe(1)
  })
})

describe('toBuffer', () => {
  it('copies the samples of each speaker', () => {
    const { Context } = fakeAudio({ sampleRate: 44100 })
    const context = new Context()
    const left = Float32Array.of(0.1, 0.2, 0.3)
    const right = Float32Array.of(-0.1, -0.2, -0.3)
    const buffer = toBuffer(context, [left, right])
    expect(buffer).toMatchObject({ numberOfChannels: 2, length: 3, sampleRate: 44100 })
    expect(buffer.getChannelData(0)).toEqual(left)
    expect(buffer.getChannelData(1)).toEqual(right)
    expect(toBuffer(context, [left], 8000).sampleRate).toBe(8000)
  })
})

describe('playBuffer', () => {
  const setUp = () => {
    const { Context } = fakeAudio()
    const way = createSound(Context).open()
    way.context.currentTime = 2
    return { ...way, buffer: toBuffer(way.context, [new Float32Array(8)]) }
  }

  it('plays a buffer now, through a level of its own', () => {
    const { context, output, buffer } = setUp()
    playBuffer({ context, output }, buffer)
    const [source] = context.all('source')
    const level = context.all('gain')[1]
    expect(source).toMatchObject({ buffer, loop: false, started: 2, stopped: null })
    expect(source.to).toEqual([level])
    expect(level.to).toEqual([output])
    expect(level.gain.calls).toEqual([])
  })

  it('plays later, in a loop, and comes up slowly when asked to', () => {
    const { context, output, buffer } = setUp()
    playBuffer({ context, output }, buffer, { at: 5, loop: true, fadeIn: 0.5 })
    const [source] = context.all('source')
    expect(source).toMatchObject({ loop: true, started: 5 })
    expect(context.all('gain')[1].gain.calls).toEqual([
      ['setValueAtTime', 0, 5],
      ['linearRampToValueAtTime', 1, 5.5],
    ])
  })

  it('dies away when it is stopped', () => {
    const { context, output, buffer } = setUp()
    const playing = playBuffer({ context, output }, buffer, { loop: true })
    context.currentTime = 10
    playing.stop()
    const level = context.all('gain')[1]
    expect(level.gain.calls).toEqual([
      ['cancelScheduledValues', 10],
      ['setValueAtTime', 1, 10],
      ['linearRampToValueAtTime', 0, 10.03],
    ])
    expect(context.all('source')[0].stopped).toBe(10.03)
    context.currentTime = 20
    playBuffer({ context, output }, buffer).stop(5)
    expect(context.all('source')[1].stopped).toBe(25)
  })

  it('says when the sound has ended, and lets go of it', () => {
    const { context, output, buffer } = setUp()
    const onEnd = vi.fn()
    playBuffer({ context, output }, buffer, { onEnd })
    playBuffer({ context, output }, buffer)
    const [first, second] = context.all('source')
    expect(onEnd).not.toHaveBeenCalled()
    first.end()
    second.end()
    expect(onEnd).toHaveBeenCalledOnce()
    expect(context.all('gain')[1].to).toEqual([])
    expect(context.all('gain')[2].to).toEqual([])
  })
})

describe('startTone', () => {
  const setUp = () => {
    const { Context } = fakeAudio()
    const way = createSound(Context).open()
    way.context.currentTime = 1
    return way
  }

  it('starts a tone of a pitch and a shape, on one side or both', () => {
    const { context, output } = setUp()
    startTone({ context, output }, { frequency: 1000, wave: 'square', pan: -1 })
    const [tone] = context.all('tone')
    const [side] = context.all('side')
    const level = context.all('gain')[1]
    expect(tone).toMatchObject({ type: 'square', started: 1, stopped: null })
    expect(tone.frequency.value).toBe(1000)
    expect(side.pan.value).toBe(-1)
    expect(tone.to).toEqual([level])
    expect(level.to).toEqual([side])
    expect(side.to).toEqual([output])
    expect(level.gain.calls).toEqual([
      ['setValueAtTime', 0, 1],
      ['linearRampToValueAtTime', 1, 1.03],
    ])
  })

  it('glides to a new pitch and side while it sounds', () => {
    const { context, output } = setUp()
    const playing = startTone({ context, output }, { frequency: 440, wave: 'sine', pan: 0 })
    context.currentTime = 4
    playing.set({ frequency: 880, wave: 'triangle', pan: 1 })
    const [tone] = context.all('tone')
    expect(tone.type).toBe('triangle')
    expect(tone.frequency.calls).toEqual([['setTargetAtTime', 880, 4, 0.015]])
    expect(context.all('side')[0].pan.calls).toEqual([['setTargetAtTime', 1, 4, 0.015]])
  })

  it('dies away when it is stopped, and lets go of what it used', () => {
    const { context, output } = setUp()
    const playing = startTone({ context, output }, { frequency: 440, wave: 'sine', pan: 0 })
    context.currentTime = 6
    playing.stop()
    const [tone] = context.all('tone')
    expect(tone.stopped).toBe(6.03)
    expect(context.all('gain')[1].gain.calls.slice(2)).toEqual([
      ['cancelScheduledValues', 6],
      ['setValueAtTime', 1, 6],
      ['linearRampToValueAtTime', 0, 6.03],
    ])
    tone.end()
    expect(context.all('side')[0].to).toEqual([])
  })
})
