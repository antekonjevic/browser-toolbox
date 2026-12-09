import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import SocialCharacterCounter from './View.jsx'

const cell = (id, name) => document.querySelector(`[data-output="${id}"] [data-cell="${name}"]`)

describe('SocialCharacterCounter', () => {
  it('shows what is left of every limit, and what is over', async () => {
    renderWithTheme(<SocialCharacterCounter />)
    await vi.waitFor(() => expect(cell('x-post', 'left')).toHaveTextContent('280'))
    expect(cell('facebook-post', 'left')).toHaveTextContent('63,206')

    fireEvent.change(screen.getByRole('textbox', { name: 'Your post' }), {
      target: { value: 'a'.repeat(300) },
    })
    await vi.waitFor(() => expect(cell('x-post', 'left')).toHaveTextContent('20 over'))
    expect(cell('x-post', 'used')).toHaveTextContent('300')
    expect(cell('bluesky-post', 'left')).toHaveTextContent(/^0$/)
    expect(cell('tiktok-bio', 'left')).toHaveTextContent('220 over')
    expect(cell('x-premium', 'left')).toHaveTextContent('24,700')
  })

  it('counts a link and an emoji as X does', async () => {
    renderWithTheme(<SocialCharacterCounter />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(cell('x-post', 'used')).toHaveTextContent('89'))
    expect(cell('mastodon-post', 'used')).toHaveTextContent('88')
    expect(cell('bluesky-post', 'used')).toHaveTextContent('113')
    expect(screen.getByText(/Limits as checked in December 2026/)).toBeInTheDocument()
  })
})
