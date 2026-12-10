import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import Stopwatch from './View.jsx'

const START = Date.parse('2026-01-31T13:30:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.getByRole('button', { name })
const face = () => screen.getByRole('timer', { name: 'Time' })
const laps = () =>
  [...document.querySelectorAll('tr[data-lap]')].map((row) =>
    [...row.children].map((cell) => cell.textContent).join(' | '),
  )

describe('Stopwatch', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START })
    document.title = 'Stopwatch'
  })
  afterEach(() => vi.useRealTimers())

  it('starts, pauses, goes on and resets', () => {
    renderWithTheme(<Stopwatch />)
    expect(face()).toHaveTextContent('00:00.00')
    expect(button('Lap')).toBeDisabled()
    expect(button('Reset')).toBeDisabled()

    press('Start')
    expect(face()).toHaveTextContent('00:00.00')
    pass(62_350)
    expect(face()).toHaveTextContent('01:02.35')
    expect(document.title).toBe('01:02 | Stopwatch')

    press('Pause')
    expect(document.title).toBe('Stopwatch')
    pass(60_000)
    expect(face()).toHaveTextContent('01:02.35')
    expect(button('Lap')).toBeDisabled()

    press('Resume')
    pass(1000)
    expect(face()).toHaveTextContent('01:03.35')

    press('Reset')
    expect(face()).toHaveTextContent('00:00.00')
    expect(button('Start')).toBeEnabled()
    expect(button('Reset')).toBeDisabled()
  })

  it('lists the laps, the newest first, and names the fastest and slowest', () => {
    renderWithTheme(<Stopwatch />)
    expect(document.querySelector('[data-output="laps"]')).toHaveTextContent('No laps yet.')
    press('Start')
    pass(10_000)
    press('Lap')
    expect(laps()).toEqual(['1 | 00:10.00 | 00:10.00 | '])
    expect(document.querySelector('[data-output="laps"]')).toHaveTextContent('1 lap, the newest')
    pass(5500)
    press('Lap')
    pass(20_000)
    press('Lap')
    expect(laps()).toEqual([
      '3 | 00:20.00 | 00:35.50 | slowest',
      '2 | 00:05.50 | 00:15.50 | fastest',
      '1 | 00:10.00 | 00:10.00 | ',
    ])
    expect(document.querySelector('[data-output="laps"]')).toHaveTextContent('3 laps, the newest')
    // The last column has a heading for screen readers only.
    const heading = document.querySelector('th:last-child > *')
    expect(heading).toHaveTextContent('Note')
    expect(heading.className).toContain('VisuallyHidden')
    expect(button('Copy laps')).toBeEnabled()

    press('Reset')
    expect(laps()).toEqual([])
  })
})
