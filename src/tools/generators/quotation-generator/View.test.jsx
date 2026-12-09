import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import QuotationGenerator from './View.jsx'

describe('QuotationGenerator', () => {
  it('shows the example as a document ready to print', async () => {
    renderWithTheme(<QuotationGenerator />)
    expect(screen.queryByRole('region', { name: /^Quotation/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const sheet = within(await screen.findByRole('region', { name: 'Quotation Q-0117' }))
    expect(sheet.getByRole('heading', { name: 'Quotation' })).toBeInTheDocument()
    expect(sheet.getByRole('row', { name: 'Total $2,262.43' })).toBeInTheDocument()
    expect(sheet.getByRole('row', { name: 'Discount (5%) -$110.00' })).toBeInTheDocument()
    expect(sheet.getByText('Prepared for')).toBeInTheDocument()
    expect(sheet.getByText('Valid until')).toBeInTheDocument()
    await vi.waitFor(() =>
      expect(document.querySelector('body > [data-print-root]')).toHaveTextContent(
        'Quotation Q-0117'.slice(-6),
      ),
    )
  })
})
