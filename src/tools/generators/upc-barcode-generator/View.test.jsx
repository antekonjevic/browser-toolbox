import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import UpcBarcodeGenerator from './View.jsx'

const image = () => document.querySelector('[data-output="image"]')
const number = () => document.querySelector('[data-output="number"]')

describe('UpcBarcodeGenerator', () => {
  it('works out the check digit and draws the barcode', async () => {
    renderWithTheme(<UpcBarcodeGenerator />)
    expect(image()).toBeNull()
    expect(number()).toBeNull()
    await userEvent.type(screen.getByRole('textbox', { name: /11 or 12 digits/ }), '03600029145')
    await vi.waitFor(() => expect(number()).toHaveTextContent('036000291452'))
    expect(image()).toHaveAttribute('alt', 'UPC-A barcode for 036000291452')
    expect(decodeURIComponent(image().src)).toContain('viewBox="0 0 117 80"')
    expect(screen.getByRole('button', { name: 'Download PNG' })).toBeEnabled()
  })

  it('says what the check digit should be', async () => {
    renderWithTheme(<UpcBarcodeGenerator />)
    await userEvent.type(screen.getByRole('textbox', { name: /11 or 12 digits/ }), '036000291453')
    expect(await screen.findByText(/The last digit should be 2, not 3/)).toBeInTheDocument()
    expect(image()).toBeNull()
  })
})
