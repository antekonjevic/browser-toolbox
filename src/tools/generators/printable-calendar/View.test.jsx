import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import PrintableCalendar from './View.jsx'

const calendar = (name) => screen.findByRole('region', { name: `Calendar for ${name}` })
const printed = () => document.querySelector('body > [data-print-root]')
const cells = (row) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

describe('PrintableCalendar', () => {
  it('shows the current month until another is chosen', async () => {
    renderWithTheme(<PrintableCalendar />)
    const today = new Date()
    const title = today.toLocaleString('en-US', { month: 'long', year: 'numeric' })
    const sheet = await calendar(title)
    expect(within(sheet).getByRole('heading', { name: title })).toBeInTheDocument()
    expect(within(sheet).getAllByRole('columnheader')[0]).toHaveTextContent('Monday')
    expect(within(sheet).getByRole('cell', { name: String(today.getDate()) })).toBeInTheDocument()
  })

  it('lays out the month of the example, and prints it in landscape', async () => {
    renderWithTheme(<PrintableCalendar />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('2')
    const sheet = await calendar('February 2028')
    const rows = within(sheet).getAllByRole('row')
    // A header and five weeks: 1 February 2028 is a Tuesday, and the month has 29 days.
    expect(rows).toHaveLength(6)
    expect(cells(rows[1])).toEqual(['', '1', '2', '3', '4', '5', '6'])
    expect(cells(rows[5])).toEqual(['28', '29', '', '', '', '', ''])
    await vi.waitFor(() => expect(printed()).toHaveTextContent('February 2028'))
    expect(printed().querySelector('style').textContent).toBe(
      '@page { size: A4 landscape; margin: 15mm; }',
    )

    await userEvent.click(
      within(screen.getByRole('radiogroup', { name: 'Week starts on' })).getByText('Sunday'),
    )
    await vi.waitFor(async () =>
      expect(cells(within(await calendar('February 2028')).getAllByRole('row')[1])).toEqual([
        '',
        '',
        '1',
        '2',
        '3',
        '4',
        '5',
      ]),
    )
  })

  it('puts the twelve months of a year on one portrait page', async () => {
    renderWithTheme(<PrintableCalendar />)
    await userEvent.click(screen.getByText('A whole year'))
    await userEvent.type(screen.getByRole('textbox', { name: /Year/ }), '2027')
    const sheet = await calendar('2027')
    expect(within(sheet).getAllByRole('table')).toHaveLength(12)
    const june = within(sheet).getByRole('table', { name: 'June' })
    expect(within(june).getAllByRole('columnheader')[0]).toHaveAccessibleName('Monday')
    expect(within(june).getAllByRole('columnheader')[0]).toHaveTextContent('Mo')
    expect(cells(within(june).getAllByRole('row')[1])).toEqual(['', '1', '2', '3', '4', '5', '6'])
    expect(screen.queryByRole('combobox', { name: 'Month' })).toBeNull()
    expect(printed().querySelector('style').textContent).toContain('size: A4 portrait')
  })

  it('keeps to the years of the calendar in use today', async () => {
    renderWithTheme(<PrintableCalendar />)
    await userEvent.type(screen.getByRole('textbox', { name: /Year/ }), '1200')
    expect(await screen.findByText('Enter a number from 1583 to 9999.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /Calendar for/ })).toBeNull()
  })
})
