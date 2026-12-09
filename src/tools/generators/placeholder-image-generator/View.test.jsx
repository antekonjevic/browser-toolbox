import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import PlaceholderImageGenerator from './View.jsx'

const image = () => document.querySelector('[data-output="image"]')
const drawn = () => decodeURIComponent(image().src)

describe('PlaceholderImageGenerator', () => {
  it('shows the size until there is a text', async () => {
    renderWithTheme(<PlaceholderImageGenerator />)
    await vi.waitFor(() => expect(drawn()).toContain('>600 × 400</text>'))
    expect(image()).toHaveAttribute('alt', 'Placeholder image, 600 by 400 pixels: 600 × 400')

    const width = screen.getByRole('textbox', { name: 'Width in pixels' })
    await userEvent.clear(width)
    expect(image()).toBeNull()
    await userEvent.type(width, '320')
    await userEvent.type(screen.getByRole('textbox', { name: /^Text(?! color)/ }), 'Avatar')
    await vi.waitFor(() => expect(drawn()).toContain('>Avatar</text>'))
    expect(drawn()).toContain('viewBox="0 0 320 400"')
    expect(screen.getByRole('button', { name: 'PNG at 2×' })).toBeEnabled()
  })

  it('keeps to the largest size it draws', async () => {
    renderWithTheme(<PlaceholderImageGenerator />)
    const height = screen.getByRole('textbox', { name: 'Height in pixels' })
    await userEvent.clear(height)
    await userEvent.type(height, '9000')
    expect(await screen.findByText('Enter a number from 1 to 4000.')).toBeInTheDocument()
    expect(image()).toBeNull()
  })
})
