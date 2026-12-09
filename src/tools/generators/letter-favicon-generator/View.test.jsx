import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import LetterFaviconGenerator from './View.jsx'

const drawn = () => decodeURIComponent(document.querySelector('[data-output="image"]').src)
const tag = () => screen.getByRole('textbox', { name: /Tag for the page's head/ })

describe('LetterFaviconGenerator', () => {
  it('draws the default letter at once, and follows the form', async () => {
    renderWithTheme(<LetterFaviconGenerator />)
    await vi.waitFor(() => expect(drawn()).toContain('>A</text>'))
    expect(tag().value).toMatch(/^<link rel="icon" href="data:image\/svg\+xml,%3Csvg.*">$/)
    for (const size of [32, 180, 512]) {
      expect(screen.getByRole('button', { name: `PNG ${size} px` })).toBeEnabled()
    }

    const letters = screen.getByRole('textbox', { name: /Letters/ })
    await userEvent.clear(letters)
    await userEvent.type(letters, 'ok')
    await userEvent.click(screen.getByText('Circle'))
    await vi.waitFor(() => expect(drawn()).toContain('font-size="30"'))
    expect(drawn()).toContain('<circle cx="32" cy="32" r="32" fill="#1c7ed6"/>')

    fireEvent.change(screen.getByLabelText('Pick: Background'), { target: { value: '#ff0000' } })
    await vi.waitFor(() => expect(drawn()).toContain('fill="#ff0000"'))
    expect(screen.getByRole('textbox', { name: 'Background' })).toHaveValue('#ff0000')
  })

  it('explains a color it cannot read', async () => {
    renderWithTheme(<LetterFaviconGenerator />)
    const color = screen.getByRole('textbox', { name: 'Letter color' })
    await userEvent.clear(color)
    await userEvent.type(color, 'white')
    expect(
      await screen.findByText('The letter color must be a hex color such as #1c7ed6.'),
    ).toBeInTheDocument()
    expect(tag()).toHaveValue('')
  })
})
