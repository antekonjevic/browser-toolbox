import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import Ean13BarcodeGenerator from './View.jsx'

const image = () => document.querySelector('[data-output="image"]')
const number = () => document.querySelector('[data-output="number"]')

describe('Ean13BarcodeGenerator', () => {
  it('works out the check digit and draws the barcode', async () => {
    renderWithTheme(<Ean13BarcodeGenerator />)
    expect(image()).toBeNull()
    expect(number()).toBeNull()
    await userEvent.type(screen.getByRole('textbox', { name: /12 or 13 digits/ }), '590123412345')
    await vi.waitFor(() => expect(number()).toHaveTextContent('5901234123457'))
    expect(image()).toHaveAttribute('alt', 'EAN-13 barcode for 5901234123457')
    expect(decodeURIComponent(image().src)).toContain('viewBox="0 0 117 80"')
    expect(screen.getByRole('button', { name: 'Download PNG' })).toBeEnabled()
  })

  it('says what the check digit should be', async () => {
    renderWithTheme(<Ean13BarcodeGenerator />)
    await userEvent.type(screen.getByRole('textbox', { name: /12 or 13 digits/ }), '5901234123458')
    expect(await screen.findByText(/The last digit should be 7, not 8/)).toBeInTheDocument()
    expect(image()).toBeNull()
  })
})
