import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import ChicagoCitationGenerator from './View.jsx'

const formatted = () => document.querySelector('[data-output="formatted"]')

describe('ChicagoCitationGenerator', () => {
  it('shows the example with its title in italics', async () => {
    renderWithTheme(<ChicagoCitationGenerator />)
    expect(screen.getByText('Enter at least a title to see the citation.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy as plain text' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() =>
      expect(formatted()).toHaveTextContent(
        'Austen, Jane. Pride and Prejudice. Penguin Classics, 2003.',
      ),
    )
    expect(formatted().querySelector('i')).toHaveTextContent('Pride and Prejudice')
    expect(screen.getByRole('button', { name: 'Copy with formatting' })).toBeEnabled()
  })

  it('asks for the fields of the chosen source, and explains a bad date', async () => {
    renderWithTheme(<ChicagoCitationGenerator />)
    expect(screen.queryByRole('textbox', { name: 'Journal' })).toBeNull()
    await userEvent.click(screen.getByText('Journal article'))
    expect(screen.getByRole('textbox', { name: 'Journal' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Publisher' })).toBeNull()

    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'A' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Date published' }), {
      target: { value: 'soon' },
    })
    expect(await screen.findByText(/The date published must be a year/)).toBeInTheDocument()
    expect(formatted()).toBeNull()
  })
})
