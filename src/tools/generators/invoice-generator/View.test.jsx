import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import InvoiceGenerator from './View.jsx'

describe('InvoiceGenerator', () => {
  it('shows the example as a document ready to print', async () => {
    renderWithTheme(<InvoiceGenerator />)
    expect(screen.queryByRole('region', { name: /^Invoice/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const sheet = within(await screen.findByRole('region', { name: 'Invoice INV-0042' }))
    expect(sheet.getByRole('heading', { name: 'Invoice' })).toBeInTheDocument()
    expect(sheet.getByRole('row', { name: 'Amount due £2,368.80' })).toBeInTheDocument()
    expect(
      sheet.getByRole('row', { name: 'Hosting, per month 12 £14.50 £174.00' }),
    ).toBeInTheDocument()
    expect(sheet.getByText('Bill to')).toBeInTheDocument()
    expect(sheet.getByText('Due date')).toBeInTheDocument()
    await vi.waitFor(() =>
      expect(document.querySelector('body > [data-print-root]')).toHaveTextContent(
        'Invoice INV-0042'.slice(-6),
      ),
    )
  })
})
