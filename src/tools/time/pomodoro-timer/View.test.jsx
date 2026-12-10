import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import PomodoroTimer from './View.jsx'

const START = Date.parse('2026-01-31T13:30:00Z')
const MIN = 60_000
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.queryByRole('button', { name })
const face = () => screen.getByRole('timer', { name: 'Time left' })
const phase = () => document.querySelector('[data-output="phase"]')
const finished = () => document.querySelector('[data-output="finished"]')
const type = (name, value) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })

/** Counts the tones the page asks the sound system for. */
function fakeSound() {
  const tones = []
  const node = () => ({
    frequency: {},
    gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    connect() {},
    start: () => tones.push('tone'),
    stop() {},
  })
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'running'
      currentTime = 0
      createOscillator = node
      createGain = node
      close() {}
    },
  )
  return tones
}

describe('PomodoroTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START })
    document.title = 'Pomodoro timer'
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('goes from focus to a break and back by itself, with a beep at each change', () => {
    const tones = fakeSound()
    renderWithTheme(<PomodoroTimer />)
    expect(phase()).toHaveTextContent('Focus, round 1')
    expect(face()).toHaveTextContent('25:00')
    expect(button('Reset')).toBeDisabled()

    press('Start')
    pass(10 * MIN)
    expect(face()).toHaveTextContent('15:00')
    expect(document.title).toBe('15:00 Focus, round 1 | Pomodoro timer')
    expect(tones).toHaveLength(0)

    pass(15 * MIN)
    expect(phase()).toHaveTextContent('Short break after round 1')
    expect(face()).toHaveTextContent('05:00')
    expect(finished()).toHaveTextContent('Focus rounds finished: 1')
    expect(tones).toHaveLength(3)

    pass(5 * MIN)
    expect(phase()).toHaveTextContent('Focus, round 2')
    expect(face()).toHaveTextContent('25:00')
    expect(tones).toHaveLength(5)
  })

  it('pauses, goes on, skips and resets', () => {
    renderWithTheme(<PomodoroTimer />)
    press('Start')
    pass(MIN)
    press('Pause')
    expect(document.title).toBe('Pomodoro timer')
    pass(30 * MIN)
    expect(face()).toHaveTextContent('24:00')
    press('Resume')
    pass(MIN)
    expect(face()).toHaveTextContent('23:00')

    press('Skip')
    expect(phase()).toHaveTextContent('Short break after round 1')
    expect(face()).toHaveTextContent('05:00')
    expect(finished()).toHaveTextContent('Focus rounds finished: 0')
    pass(MIN)
    expect(face()).toHaveTextContent('04:00')

    press('Reset')
    expect(phase()).toHaveTextContent('Focus, round 1')
    expect(face()).toHaveTextContent('25:00')
    expect(button('Start')).toBeEnabled()
    pass(5 * MIN)
    expect(face()).toHaveTextContent('25:00')
  })

  it('follows the settings, and keeps the last good ones while a number is half typed', () => {
    const tones = fakeSound()
    renderWithTheme(<PomodoroTimer />)
    type('Focus', '50')
    expect(face()).toHaveTextContent('50:00')
    type('Focus', '')
    expect(face()).toHaveTextContent('50:00')
    expect(screen.getByText('Enter a number.')).toBeInTheDocument()
    type('Focus', '500')
    expect(screen.getByText('Enter a number from 1 to 180.')).toBeInTheDocument()
    expect(face()).toHaveTextContent('50:00')
    type('Focus', '2')
    type('Long break after', '1')
    fireEvent.click(screen.getByRole('switch', { name: 'Start the next one by itself' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Beep at each change' }))

    press('Start')
    pass(2 * MIN)
    expect(phase()).toHaveTextContent('Long break after round 1')
    expect(face()).toHaveTextContent('15:00')
    expect(tones).toHaveLength(0)
    // It waits for a click now.
    pass(20 * MIN)
    expect(face()).toHaveTextContent('15:00')
    expect(button('Start')).toBeEnabled()
    press('Skip')
    expect(phase()).toHaveTextContent('Focus, round 2')
    expect(face()).toHaveTextContent('02:00')
  })
})
