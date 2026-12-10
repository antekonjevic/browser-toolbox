import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '../../tests/fake-audio.js'
import { renderWithTheme } from '../../tests/render.jsx'
import { NoiseTool } from './NoiseTool.jsx'

const START = Date.parse('2026-01-31T22:00:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.queryByRole('button', { name })
const left = () => document.querySelector('[data-output="left"]')
const chooseSleep = (value) =>
  fireEvent.change(screen.getByLabelText('Stop by itself'), { target: { value } })

function setUp(color = 'white') {
  const audio = fakeAudio()
  vi.stubGlobal('AudioContext', audio.Context)
  const view = renderWithTheme(<NoiseTool tool={{ color }} />)
  return { ...audio, ...view }
}

/** How much a sample differs from the one before it, on average. */
const roughness = (samples) =>
  samples.reduce((sum, s, i) => sum + (i > 0 ? Math.abs(s - samples[i - 1]) : 0), 0) /
  samples.length

describe('NoiseTool', () => {
  beforeEach(() => vi.useFakeTimers({ now: START }))
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('plays ten seconds of noise in a loop, a different noise on each side', () => {
    const { made } = setUp()
    expect(made).toHaveLength(0)
    press('Play')
    const [context] = made
    const [source] = context.all('source')
    expect(source).toMatchObject({ loop: true, started: 0, stopped: null })
    expect(source.buffer).toMatchObject({ numberOfChannels: 2, length: 480_000, sampleRate: 48000 })
    expect(source.buffer.getChannelData(0)).not.toEqual(source.buffer.getChannelData(1))
    // It comes up over a third of a second, at 60% of the volume.
    expect(context.all('gain')[1].gain.calls).toEqual([
      ['setValueAtTime', 0, 0],
      ['linearRampToValueAtTime', 1, 0.3],
    ])
    expect(context.all('gain')[0].gain.value).toBeCloseTo(0.36)
    expect(button('Stop')).toHaveAttribute('data-playing', 'true')
  })

  it('dies away quickly when it is stopped, and plays the same noise again', () => {
    const { made } = setUp()
    press('Play')
    press('Stop')
    const [first] = made[0].all('source')
    expect(first.stopped).toBeCloseTo(0.3)
    expect(button('Play')).not.toHaveAttribute('data-playing')
    press('Play')
    expect(made).toHaveLength(1)
    expect(made[0].all('source')[1].buffer).toBe(first.buffer)
  })

  it('plays the color of its tool', () => {
    const rough = {}
    for (const color of ['white', 'pink', 'brown']) {
      const { made, unmount } = setUp(color)
      press('Play')
      rough[color] = roughness(made[0].all('source')[0].buffer.getChannelData(0))
      unmount()
      vi.unstubAllGlobals()
    }
    // The deeper the noise, the less one sample differs from the next.
    expect(rough.white).toBeGreaterThan(rough.pink * 2)
    expect(rough.pink).toBeGreaterThan(rough.brown * 5)
  })

  it('follows the volume slider', () => {
    const { made } = setUp()
    press('Play')
    const slider = screen.getByRole('slider', { name: 'Volume' })
    expect(slider).toHaveAttribute('aria-valuetext', '60%')
    fireEvent.keyDown(slider, { key: 'End' })
    expect(made[0].all('gain')[0].gain.calls.at(-1)).toEqual(['setTargetAtTime', 1, 0, 0.015])
  })

  it('stops by itself after the time that was chosen, dying away slowly', () => {
    const { made } = setUp()
    chooseSleep('15')
    expect(left()).toBeEmptyDOMElement()
    press('Play')
    expect(left()).toHaveTextContent('Stops in 15:00')
    pass(60_000)
    expect(left()).toHaveTextContent('Stops in 14:00')
    pass(14 * 60_000 - 500)
    expect(left()).toHaveTextContent('Stops in 00:01')
    expect(button('Stop')).toBeInTheDocument()
    pass(500)
    expect(button('Play')).toBeInTheDocument()
    expect(left()).toBeEmptyDOMElement()
    expect(made[0].all('source')[0].stopped).toBe(5)
    expect(made[0].all('gain')[1].gain.calls.at(-1)).toEqual(['linearRampToValueAtTime', 0, 5])
  })

  it('counts from the moment the time is chosen, and plays on when it is taken back', () => {
    setUp()
    press('Play')
    expect(left()).toBeEmptyDOMElement()
    pass(20 * 60_000)
    chooseSleep('30')
    expect(left()).toHaveTextContent('Stops in 30:00')
    pass(10 * 60_000)
    expect(left()).toHaveTextContent('Stops in 20:00')
    chooseSleep('0')
    expect(left()).toBeEmptyDOMElement()
    pass(3 * 3_600_000)
    expect(button('Stop')).toBeInTheDocument()
  })

  it('wakes up past the end after the tab has slept', () => {
    setUp()
    chooseSleep('15')
    press('Play')
    // A sleeping tab runs no timers: the next tick comes long after the end.
    vi.setSystemTime(START + 3_600_000)
    pass(500)
    expect(button('Play')).toBeInTheDocument()
  })

  it('lets go of the sound system when the page is left', () => {
    const { made, unmount } = setUp()
    press('Play')
    unmount()
    expect(made[0].closed).toBe(true)
  })

  it('says so where the browser has no sound for pages', () => {
    vi.stubGlobal('AudioContext', undefined)
    renderWithTheme(<NoiseTool tool={{ color: 'white' }} />)
    press('Play')
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(
      'This browser cannot play sound from a web page.',
    )
    expect(button('Play')).toBeInTheDocument()
  })
})
