import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import ChessClock from './View.jsx'

const START = Date.parse('2026-01-31T13:30:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.getByRole('button', { name })
const face = (player) => screen.getByRole('timer', { name: `Time of Player ${player}` })
const status = () => document.querySelector('[data-output="status"]')
const moves = () =>
  [...document.querySelectorAll('[data-output="moves"]')].map((count) => count.textContent)
const type = (name, value) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })

describe('ChessClock', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START })
    document.title = 'Chess clock'
  })
  afterEach(() => {
    vi.useRealTimers()
    delete navigator.wakeLock
  })

  it('shows the time that is set, and waits for it to be right', () => {
    renderWithTheme(<ChessClock />)
    expect(face(1)).toHaveTextContent('05:00')
    expect(face(2)).toHaveTextContent('05:00')
    expect(status()).toHaveTextContent('Press Start: Player 1 moves first.')
    expect(button('End turn: Player 1')).toBeDisabled()

    type('Minutes for each player', '1.5')
    expect(face(1)).toHaveTextContent('01:30')
    type('Minutes for each player', '500')
    expect(screen.getByText('Enter a number from 0.5 to 180.')).toBeInTheDocument()
    expect(face(1)).toHaveTextContent('--:--')
    expect(status()).toHaveTextContent('Set the time for the game.')
    expect(button('Start')).toBeDisabled()
    type('Minutes for each player', '')
    expect(button('Start')).toBeDisabled()
  })

  it('runs one clock at a time and passes the turn with the increment', () => {
    renderWithTheme(<ChessClock />)
    type('Minutes for each player', '3')
    type('Seconds added after each move', '2')
    press('Start')
    expect(screen.queryByRole('textbox', { name: 'Minutes for each player' })).toBeNull()
    expect(status()).toHaveTextContent('Player 1 to move.')
    expect(document.querySelector('[data-active]').dataset.player).toBe('0')
    expect(button('End turn: Player 2')).toBeDisabled()

    pass(5000)
    expect(face(1)).toHaveTextContent('02:55')
    expect(face(2)).toHaveTextContent('03:00')
    expect(document.title).toBe('02:55 Player 1 | Chess clock')

    press('End turn: Player 1')
    expect(face(1)).toHaveTextContent('02:57')
    expect(status()).toHaveTextContent('Player 2 to move.')
    expect(moves()).toEqual(['1 move', '0 moves'])
    expect(button('End turn: Player 1')).toBeDisabled()
    pass(10_000)
    expect(face(1)).toHaveTextContent('02:57')
    expect(face(2)).toHaveTextContent('02:50')

    press('Pause')
    expect(status()).toHaveTextContent('Paused.')
    expect(document.title).toBe('Chess clock')
    expect(button('End turn: Player 2')).toBeDisabled()
    pass(60_000)
    expect(face(2)).toHaveTextContent('02:50')
    press('Resume')
    pass(1000)
    expect(face(2)).toHaveTextContent('02:49')

    press('Reset')
    expect(face(1)).toHaveTextContent('03:00')
    expect(moves()).toEqual(['', ''])
    expect(screen.getByRole('textbox', { name: 'Minutes for each player' })).toHaveValue('3')
  })

  it('stops when a player runs out of time', () => {
    renderWithTheme(<ChessClock />)
    type('Minutes for each player', '0.5')
    press('Start')
    pass(20_500)
    expect(face(1)).toHaveTextContent('00:09.5')
    pass(9400)
    expect(face(1)).toHaveTextContent('00:00.1')
    expect(status()).toHaveTextContent('Player 1 to move.')
    pass(100)
    expect(face(1)).toHaveTextContent('00:00.0')
    expect(status()).toHaveTextContent('Player 1 ran out of time.')
    expect(button('End turn: Player 1')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Resume' })).toBeNull()
    expect(document.querySelector('[data-active]')).toBeNull()
    pass(5000)
    expect(face(2)).toHaveTextContent('00:30')
  })

  it('keeps the screen awake while a clock runs', async () => {
    const lock = { release: vi.fn() }
    navigator.wakeLock = { request: vi.fn(() => Promise.resolve(lock)) }
    const { unmount } = renderWithTheme(<ChessClock />)
    expect(navigator.wakeLock.request).not.toHaveBeenCalled()
    press('Start')
    await act(() => Promise.resolve())
    expect(navigator.wakeLock.request).toHaveBeenCalledWith('screen')
    press('Pause')
    expect(lock.release).toHaveBeenCalledTimes(1)

    // Paused before the browser has answered: the lock is given back as soon as it comes.
    let answer
    navigator.wakeLock.request = vi.fn(() => new Promise((resolve) => (answer = resolve)))
    press('Resume')
    press('Pause')
    await act(async () => answer(lock))
    expect(lock.release).toHaveBeenCalledTimes(2)

    // A browser that refuses does not stop the clock.
    navigator.wakeLock.request = vi.fn(() => Promise.reject(new Error('not allowed')))
    press('Resume')
    await act(() => Promise.resolve())
    pass(1000)
    expect(face(1)).toHaveTextContent('04:59')
    unmount()
  })
})
