import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import SerpPreview from './View.jsx'
import { examples } from './tool.js'

const shown = (id) => document.querySelector(`[data-output="${id}"]`)

describe('SerpPreview', () => {
  it('shows the example as a search result', async () => {
    renderWithTheme(<SerpPreview />)
    expect(
      screen.getByText('Enter a title and an address to see the search result.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const [{ output }] = examples
    await vi.waitFor(() => expect(shown('title')).toHaveTextContent(output.title))
    expect(shown('site')).toHaveTextContent('example.com')
    expect(shown('trail')).toHaveTextContent('https://www.example.com › bags › leather')
    expect(shown('description')).toHaveTextContent(output.description)
    expect(shown('titleFit')).toHaveTextContent(output.titleFit)
    expect(shown('descriptionFit')).toHaveTextContent(output.descriptionFit)
  })

  it('cuts a title that is too long', async () => {
    renderWithTheme(<SerpPreview />)
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Page title' }),
      'A title that goes on and on, far past the room a search result has for it',
    )
    await userEvent.type(screen.getByRole('textbox', { name: 'Page address' }), 'example.com')
    await vi.waitFor(() => expect(shown('title')).toHaveTextContent(/ \.\.\.$/))
    expect(shown('titleFit')).toHaveTextContent(/^Too long: 73 characters/)
    expect(shown('descriptionFit')).toHaveTextContent(/^Empty/)
  })
})
