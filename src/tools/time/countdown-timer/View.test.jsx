import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import CountdownTimer from './View.jsx'

const START = Date.parse('2026-01-31T13:30:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.queryByRole('button', { name })
const face = () => screen.getByRole('timer', { name: 'Time left' })
const status = () => document.querySelector('[data-output="status"]')
const type = (name, value) => fireEvent.change(screen.getByLabelText(name), { target: { value } })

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

describe('CountdownTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START })
    document.title = 'Countdown timer'
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('counts a length of time down, beeps, and says when it is over', () => {
    const tones = fakeSound()
    renderWithTheme(<CountdownTimer />)
    expect(face()).toHaveTextContent('00:00')
    type('Length', '3s')
    press('Start')
    expect(face()).toHaveTextContent('00:03')
    expect(screen.queryByLabelText('Length')).toBeNull()
    pass(1000)
    expect(face()).toHaveTextContent('00:02')
    expect(status()).toHaveTextContent('Ends Sat 31 Jan 2026, 13:30')
    expect(document.title).toBe('00:02 | Countdown timer')
    expect(tones).toHaveLength(0)
    pass(2000)
    expect(face()).toHaveTextContent('00:00')
    expect(status()).toHaveTextContent('Time is up')
    expect(document.title).toBe('Time is up | Countdown timer')
    expect(tones).toHaveLength(3)
    expect(button('Pause')).toBeNull()
    pass(5000)
    expect(tones).toHaveLength(3)

    press('Reset')
    expect(document.title).toBe('Countdown timer')
    expect(screen.getByLabelText('Length')).toHaveValue('3s')
    expect(status()).toHaveTextContent('')
  })

  it('pauses and goes on from where it was', () => {
    renderWithTheme(<CountdownTimer />)
    press('Start')
    expect(face()).toHaveTextContent('05:00')
    pass(61_000)
    expect(face()).toHaveTextContent('03:59')
    press('Pause')
    expect(status()).toHaveTextContent('Paused')
    pass(600_000)
    expect(face()).toHaveTextContent('03:59')
    press('Resume')
    pass(59_000)
    expect(face()).toHaveTextContent('03:00')
    expect(status()).toHaveTextContent('Ends Sat 31 Jan 2026, 13:45')
  })

  it('stays silent with the beep turned off', () => {
    const tones = fakeSound()
    renderWithTheme(<CountdownTimer />)
    type('Length', '2s')
    fireEvent.click(screen.getByRole('switch', { name: 'Beep at the end' }))
    press('Start')
    pass(2500)
    expect(status()).toHaveTextContent('Time is up')
    expect(tones).toHaveLength(0)
  })

  it('counts to a date and time, without a pause', () => {
    renderWithTheme(<CountdownTimer />)
    fireEvent.click(screen.getByRole('radio', { name: 'To a date and time' }))
    press('Start')
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(
      'Choose the date and the time to count down to.',
    )
    type('Date and time', '2026-02-01T14:30')
    press('Start')
    expect(document.querySelector('[data-tool-error]')).toBeNull()
    expect(face()).toHaveTextContent('1d 01:00:00')
    expect(button('Pause')).toBeNull()
    pass(3_600_000)
    expect(face()).toHaveTextContent('1d 00:00:00')
    expect(status()).toHaveTextContent('Ends Sun 1 Feb 2026, 14:30')
  })

  it('says what is wrong with a length it cannot read', () => {
    renderWithTheme(<CountdownTimer />)
    type('Length', 'a while')
    press('Start')
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent('not a length of time')
    expect(button('Reset')).toBeNull()
  })

  it('leaves the tab title as it was when the page is left', () => {
    const { unmount } = renderWithTheme(<CountdownTimer />)
    press('Start')
    pass(1000)
    expect(document.title).toBe('04:59 | Countdown timer')
    unmount()
    expect(document.title).toBe('Countdown timer')
  })
})
