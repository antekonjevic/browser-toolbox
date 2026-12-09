import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import EmojiFaviconGenerator from './View.jsx'

const drawn = () => decodeURIComponent(document.querySelector('[data-output="image"]').src)
const tag = () => screen.getByRole('textbox', { name: /Tag for the page's head/ })

describe('EmojiFaviconGenerator', () => {
  it('draws the emoji, with a background only when asked', async () => {
    renderWithTheme(<EmojiFaviconGenerator />)
    await vi.waitFor(() => expect(drawn()).toContain('font-size="52">🚀</text>'))
    expect(tag().value).toContain('%F0%9F%9A%80')
    expect(screen.queryByRole('textbox', { name: 'Background' })).toBeNull()

    await userEvent.click(screen.getByRole('switch', { name: 'Background behind the emoji' }))
    await vi.waitFor(() => expect(drawn()).toContain('rx="14" fill="#ffe066"'))
    expect(drawn()).toContain('font-size="40">🚀</text>')
    expect(screen.getByRole('textbox', { name: 'Background' })).toHaveValue('#ffe066')
  })

  it('takes one emoji only', async () => {
    renderWithTheme(<EmojiFaviconGenerator />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(drawn()).toContain('>🦊</text>'))
    await userEvent.type(screen.getByRole('textbox', { name: /Emoji/ }), '🦊')
    expect(await screen.findByText('Enter one emoji.')).toBeInTheDocument()
    expect(document.querySelector('[data-output="image"]')).toBeNull()
  })
})
