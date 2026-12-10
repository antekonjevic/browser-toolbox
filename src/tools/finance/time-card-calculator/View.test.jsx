import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const rows = () => document.querySelectorAll('[data-shift]')
const time = (name) => screen.getByLabelText(name)
const set = (name, value) => fireEvent.change(time(name), { target: { value } })
const breakdown = () => screen.getByRole('textbox', { name: 'Each shift' })

describe('time card calculator', () => {
  it('adds up a week of five shifts to begin with', async () => {
    renderWithTheme(<View />)
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('40:00'))
    expect(result('decimal')).toHaveTextContent('40 hours')
    expect(result('count')).toHaveTextContent('5')
    expect(result('pay')).toHaveTextContent('No hourly pay given')
    expect(rows()).toHaveLength(5)
    expect(breakdown().value.split('\n')).toHaveLength(5)
  })

  it('says how a night shift is entered', () => {
    renderWithTheme(<View />)
    expect(screen.getByRole('group', { name: 'Shifts' })).toHaveTextContent(
      'A shift that ends before it starts is a night shift: it ends the next day.',
    )
  })

  it('follows the rows as they change', async () => {
    renderWithTheme(<View />)
    set('End, shift 1', '18:30')
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('41:00'))
    await userEvent.clear(screen.getByRole('textbox', { name: 'Break in minutes, shift 1' }))
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('41:30'))
    expect(breakdown().value).toMatch(/^Shift 1: 09:00 to 18:30 = 9:30 \(9\.50 hours\)\n/)
  })

  it('adds and removes shifts, and skips a row that is still empty', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a shift' }))
    expect(rows()).toHaveLength(6)
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('5'))
    set('Start, shift 6', '22:00')
    expect(await screen.findByText('Shift 6 needs both a start and an end.')).toBeInTheDocument()
    set('End, shift 6', '06:00')
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('48:00'))
    expect(breakdown().value).toContain('Shift 6: 22:00 to 06:00 the next day = 8:00')
    await userEvent.click(screen.getByRole('button', { name: 'Remove shift 1' }))
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('40:00'))
    expect(rows()).toHaveLength(5)
  })

  it('works out the pay from an hourly rate', async () => {
    renderWithTheme(<View />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Hourly pay (optional)' }), '22.5')
    await vi.waitFor(() => expect(result('pay')).toHaveTextContent('900.00'))
  })

  it('keeps the last row', async () => {
    renderWithTheme(<View />)
    for (let left = 5; left > 1; left -= 1) {
      await userEvent.click(screen.getByRole('button', { name: 'Remove shift 1' }))
    }
    expect(rows()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Remove shift 1' })).toBeDisabled()
  })

  it('loads the example', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('28:45'))
    expect(result('pay')).toHaveTextContent('646.88')
    expect(rows()).toHaveLength(4)
  })
})
