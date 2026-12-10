import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DiscordTimestampGenerator from './View.jsx'

const row = (style) => document.querySelector(`[data-style="${style}"]`)

describe('DiscordTimestampGenerator', () => {
  it('shows the codes for the current time until a time is chosen', async () => {
    renderWithTheme(<DiscordTimestampGenerator />)
    await vi.waitFor(() => expect(row('R')).toHaveTextContent('now'))
    const seconds = Number(row('t').textContent.match(/<t:(\d+):t>/)[1])
    expect(Math.abs(seconds - Date.now() / 1000)).toBeLessThan(5)

    fireEvent.change(screen.getByLabelText(/Date and time/), {
      target: { value: '2030-01-01T00:00' },
    })
    await vi.waitFor(() => expect(row('F')).toHaveTextContent('<t:1893456000:F>'))
    expect(row('F')).toHaveTextContent('Tuesday, January 1, 2030 at 12:00 AM')
    expect(within(row('d')).getByRole('button', { name: 'Copy the short date code' })).toBeEnabled()
  })

  it('shows the example at the time it was written for', async () => {
    renderWithTheme(<DiscordTimestampGenerator />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(row('R')).toHaveTextContent('in 2 weeks'))
    expect(row('f')).toHaveTextContent('December 24, 2026 at 6:30 PM')
    expect(row('R')).toHaveTextContent('<t:1798137000:R>')
  })
})
