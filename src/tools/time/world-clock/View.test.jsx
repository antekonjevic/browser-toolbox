import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import WorldClock from './View.jsx'

const START = Date.parse('2026-01-31T13:30:05Z')
const rows = () =>
  [...document.querySelectorAll('tr[data-clock]')].map((row) =>
    [...row.children].map((cell) => cell.textContent).join(' | '),
  )
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const type = (text) =>
  fireEvent.change(screen.getByRole('textbox', { name: /^Places/ }), { target: { value: text } })

describe('WorldClock', () => {
  afterEach(() => vi.useRealTimers())

  it('shows no time until the page is ready, then ticks', () => {
    vi.useFakeTimers({ now: START })
    renderWithTheme(<WorldClock />)
    expect(rows()).toEqual([])
    pass(0)
    expect(rows()).toEqual([
      'UTC | 13:30:05 | Sat 31 Jan 2026 | UTC | your time',
      'New York | 08:30:05 | Sat 31 Jan 2026 | UTC-5 | 5 hours behind',
      'London | 13:30:05 | Sat 31 Jan 2026 | UTC | the same time',
      'Tokyo | 22:30:05 | Sat 31 Jan 2026 | UTC+9 | 9 hours ahead',
      'Sydney | 00:30:05 | Sun 1 Feb 2026 | UTC+11 | 11 hours ahead',
    ])
    pass(2000)
    expect(rows()[0]).toBe('UTC | 13:30:07 | Sat 31 Jan 2026 | UTC | your time')
  })

  it('follows the list of places, and names what it cannot find', () => {
    vi.useFakeTimers({ now: START })
    renderWithTheme(<WorldClock />)
    pass(0)
    type('Zagreb\nAtlantis\nUTC+5:30')
    expect(rows().slice(1)).toEqual([
      'Zagreb | 14:30:05 | Sat 31 Jan 2026 | UTC+1 | 1 hour ahead',
      'UTC+5:30 | 19:00:05 | Sat 31 Jan 2026 | UTC+5:30 | 5 hours 30 minutes ahead',
    ])
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent('Not found: Atlantis.')
    type('Zagreb')
    expect(document.querySelector('[data-tool-error]')).toBeNull()
  })

  it('switches to a 12-hour clock', async () => {
    renderWithTheme(<WorldClock />)
    await vi.waitFor(() => expect(rows()).toHaveLength(5))
    await userEvent.click(screen.getByRole('radio', { name: '12-hour' }))
    expect(rows()[0]).toMatch(/^UTC \| \d{1,2}:\d{2}:\d{2} [AP]M \|/)
  })
})
