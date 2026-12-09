import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import BarcodeGenerator from './View.jsx'

const image = () => document.querySelector('[data-output="image"]')
const drawn = () => decodeURIComponent(image().src)

describe('BarcodeGenerator', () => {
  it('draws the barcode as the text is typed', async () => {
    renderWithTheme(<BarcodeGenerator />)
    expect(image()).toBeNull()
    expect(screen.getByRole('button', { name: 'Download SVG' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Download PNG' })).toBeDisabled()

    await userEvent.type(screen.getByRole('textbox', { name: /Text to encode/ }), 'Box 7')
    await vi.waitFor(() => expect(image()).toHaveAttribute('alt', 'Barcode for Box 7'))
    expect(drawn()).toContain('>Box 7</text>')
    expect(screen.getByRole('button', { name: 'Download SVG' })).toBeEnabled()

    await userEvent.click(screen.getByText('Code 39'))
    await vi.waitFor(() => expect(image()).toHaveAttribute('alt', 'Barcode for BOX 7'))
    await userEvent.click(screen.getByRole('switch', { name: 'Print the text under the bars' }))
    await vi.waitFor(() => expect(drawn()).not.toContain('<text'))
  })

  it('says which character a barcode type cannot hold', async () => {
    renderWithTheme(<BarcodeGenerator />)
    await userEvent.type(screen.getByRole('textbox', { name: /Text to encode/ }), 'café')
    expect(await screen.findByText(/“é” is not one of them/)).toBeInTheDocument()
    expect(image()).toBeNull()
  })
})
