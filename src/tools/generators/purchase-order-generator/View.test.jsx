import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import PurchaseOrderGenerator from './View.jsx'

describe('PurchaseOrderGenerator', () => {
  it('shows the example as a document ready to print', async () => {
    renderWithTheme(<PurchaseOrderGenerator />)
    expect(screen.queryByRole('region', { name: /^Purchase order/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const sheet = within(await screen.findByRole('region', { name: 'Purchase order PO-2026-018' }))
    expect(sheet.getByRole('heading', { name: 'Purchase order' })).toBeInTheDocument()
    expect(sheet.getByRole('row', { name: 'Total €3,704.95' })).toBeInTheDocument()
    expect(sheet.getByText('Supplier')).toBeInTheDocument()
    expect(sheet.getByText('Ship to')).toBeInTheDocument()
    expect(sheet.getByText(/Lager 2/)).toBeInTheDocument()
    expect(sheet.getByText('Deliver by')).toBeInTheDocument()
    await vi.waitFor(() =>
      expect(document.querySelector('body > [data-print-root]')).toHaveTextContent(
        'Purchase order PO-2026-018'.slice(-6),
      ),
    )
  })
})
