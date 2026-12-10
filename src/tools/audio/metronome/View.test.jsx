import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '../../../../tests/fake-audio.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import Metronome from './View.jsx'

const START = Date.parse('2026-01-31T13:30:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const type = (value) => fireEvent.change(screen.getByLabelText('Tempo'), { target: { value } })
const output = (id) => document.querySelector(`[data-output="${id}"]`)
const dots = () => output('dots')

/** Renders the page with a sound system whose clock follows the test's timers. */
function setUp() {
  const audio = fakeAudio({ clock: () => (Date.now() - START) / 1000 })
  vi.stubGlobal('AudioContext', audio.Context)
  const view = renderWithTheme(<Metronome />)
  /** When each click was asked to sound, and whether it is the high one. */
  const clicks = () => {
    const sources = audio.made[0].all('source')
    const high = sources.map(({ buffer }) => buffer).find((buffer) => buffer !== sources[1].buffer)
    return sources.map((source) => [Number(source.started.toFixed(3)), source.buffer === high])
  }
  return { ...audio, ...view, clicks }
}

describe('Metronome', () => {
  beforeEach(() => vi.useFakeTimers({ now: START }))
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  })

  it('starts silent at 120 beats a minute, and names that tempo', () => {
    const { made } = setUp()
    expect(made).toHaveLength(0)
    expect(screen.getByLabelText('Tempo')).toHaveValue('120')
    expect(output('name')).toHaveTextContent('Allegro')
    expect(dots()).not.toHaveAttribute('data-beat')
    expect(output('beat')).toHaveTextContent('0.5 s')
    expect(dots().children).toHaveLength(4)
  })

  it('clicks on every beat, higher on the first of each bar', () => {
    const { clicks } = setUp()
    press('Start')
    pass(2450)
    expect(clicks()).toEqual([
      [0.1, true],
      [0.6, false],
      [1.1, false],
      [1.6, false],
      [2.1, true],
      [2.6, false],
    ])
  })

  it('hands each beat to the sound system a little before it sounds, not all at once', () => {
    const { made } = setUp()
    press('Start')
    pass(0)
    expect(made[0].all('source')).toHaveLength(1)
    pass(375)
    expect(made[0].all('source')).toHaveLength(1)
    pass(25)
    expect(made[0].all('source')).toHaveLength(2)
  })

  it('shows which beat sounds', () => {
    setUp()
    press('Start')
    pass(50)
    expect(dots()).not.toHaveAttribute('data-beat')
    pass(75)
    expect(dots()).toHaveAttribute('data-beat', '0')
    pass(500)
    expect(dots()).toHaveAttribute('data-beat', '1')
    pass(1500)
    expect(dots()).toHaveAttribute('data-beat', '0')
  })

  it('takes a new tempo from the next beat on', () => {
    const { clicks } = setUp()
    press('Start')
    pass(300)
    type('60')
    pass(2000)
    expect(clicks().map(([time]) => time)).toEqual([0.1, 0.6, 1.6])
    expect(output('name')).toHaveTextContent('Larghetto')
  })

  it('keeps the last tempo while the field holds something that is none', () => {
    const { clicks } = setUp()
    press('Start')
    type('999')
    expect(screen.getByText('Enter a number from 20 to 300.')).toBeInTheDocument()
    type('')
    expect(screen.getByText('Type a tempo in beats a minute, such as 120.')).toBeInTheDocument()
    pass(1000)
    expect(clicks().map(([time]) => time)).toEqual([0.1, 0.6, 1.1])
  })

  it('counts bars of another length, with or without the higher click', () => {
    const { clicks } = setUp()
    fireEvent.change(screen.getByLabelText('Beats in a bar'), { target: { value: '3' } })
    expect(dots().children).toHaveLength(3)
    press('Start')
    pass(1950)
    expect(clicks().map(([, high]) => high)).toEqual([true, false, false, true, false])
    fireEvent.click(screen.getByLabelText('Higher click on the first beat'))
    pass(1500)
    expect(
      clicks()
        .slice(5)
        .map(([, high]) => high),
    ).toEqual([false, false, false])
  })

  it('stops, and takes back the clicks that have not sounded yet', () => {
    const { made } = setUp()
    press('Start')
    pass(450)
    const sources = made[0].all('source')
    expect(sources).toHaveLength(2)
    press('Stop')
    expect(sources[1].stopped).toBeCloseTo(0.45)
    expect(sources[1].stopped).toBeLessThan(sources[1].started)
    expect(dots()).not.toHaveAttribute('data-beat')
    pass(3000)
    expect(made[0].all('source')).toHaveLength(2)
    // Started again, it begins a new bar, with the clicks it already has.
    press('Start')
    pass(0)
    const again = made[0].all('source')[2]
    expect(again.started).toBeCloseTo(3.55)
    expect(again.buffer).toBe(sources[0].buffer)
  })

  it('hands over further ahead in the background, where pages are woken once a second', () => {
    const { made } = setUp()
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    press('Start')
    pass(0)
    expect(made[0].all('source').map(({ started }) => Number(started.toFixed(1)))).toEqual([
      0.1, 0.6, 1.1, 1.6, 2.1,
    ])
  })

  it('takes its tempo from taps', () => {
    setUp()
    press('Tap the tempo')
    expect(screen.getByLabelText('Tempo')).toHaveValue('120')
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(750)
      press('Tap the tempo')
    }
    expect(screen.getByLabelText('Tempo')).toHaveValue('80')
    expect(output('name')).toHaveTextContent('Andante')
  })

  it('follows its sliders', () => {
    const { made } = setUp()
    const tempo = screen.getByRole('slider', { name: 'Tempo on a slider, 20 to 300 BPM' })
    expect(tempo).toHaveAttribute('aria-valuetext', '120 BPM')
    fireEvent.keyDown(tempo, { key: 'ArrowRight' })
    expect(screen.getByLabelText('Tempo')).toHaveValue('121')
    type('92.5')
    expect(tempo).toHaveAttribute('aria-valuenow', '93')
    expect(tempo).toHaveAttribute('aria-valuetext', '92.5 BPM')
    press('Start')
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Volume' }), { key: 'End' })
    expect(made[0].all('gain')[0].gain.calls.at(-1).slice(0, 2)).toEqual(['setTargetAtTime', 1])
  })

  it('says so where the browser has no sound for pages', () => {
    vi.stubGlobal('AudioContext', undefined)
    renderWithTheme(<Metronome />)
    press('Start')
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(
      'This browser cannot play sound from a web page.',
    )
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })
})
