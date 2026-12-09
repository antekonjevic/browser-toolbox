import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { PrintArea } from './PrintArea.jsx'

const printed = () => document.querySelector('body > [data-print-root]')

describe('PrintArea', () => {
  afterEach(() => {
    delete window.print
  })

  it('shows the document, and keeps a copy for the printer outside the page', async () => {
    const view = renderWithTheme(
      <PrintArea label="Invoice">
        <h2>Invoice 7</h2>
      </PrintArea>,
    )
    const preview = screen.getByRole('region', { name: 'Invoice' })
    expect(within(preview).getByRole('heading', { name: 'Invoice 7' })).toBeInTheDocument()
    await vi.waitFor(() => expect(printed()).not.toBeNull())
    expect(printed()).toHaveTextContent('Invoice 7')
    expect(printed().querySelector('style').textContent).toBe('@page { size: A4; margin: 15mm; }')

    view.unmount()
    expect(printed()).toBeNull()
  })

  it('opens the print dialog', async () => {
    window.print = vi.fn()
    renderWithTheme(<PrintArea>Text</PrintArea>)
    expect(screen.getByRole('region', { name: 'Document' })).toHaveTextContent('Text')
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }))
    expect(window.print).toHaveBeenCalledOnce()
  })

  it('takes a paper size, a separate preview and more buttons', async () => {
    renderWithTheme(
      <PrintArea
        page="letter landscape"
        margin="10mm"
        preview={<p>Small picture</p>}
        actions={<button>Download</button>}
      >
        <p>Full page</p>
      </PrintArea>,
    )
    expect(screen.getByRole('region', { name: 'Document' })).toHaveTextContent('Small picture')
    expect(screen.getByRole('region', { name: 'Document' })).not.toHaveTextContent('Full page')
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument()
    await vi.waitFor(() => expect(printed()).toHaveTextContent('Full page'))
    expect(printed()).not.toHaveTextContent('Small picture')
    expect(printed().querySelector('style').textContent).toBe(
      '@page { size: letter landscape; margin: 10mm; }',
    )
  })
})
