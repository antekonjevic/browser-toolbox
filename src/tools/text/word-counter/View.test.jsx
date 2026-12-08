import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import WordCounter from './View.jsx'

const stat = (id) => document.querySelector(`[data-output="${id}"]`)

describe('WordCounter', () => {
  it('counts as the user types', async () => {
    renderWithTheme(<WordCounter />)
    expect(stat('words')).toHaveTextContent('0')
    expect(stat('readingMinutes')).toHaveTextContent('0 minutes')
    await userEvent.type(screen.getByRole('textbox', { name: 'Text' }), 'One two. Three!')
    await vi.waitFor(() => expect(stat('words')).toHaveTextContent('3'))
    expect(stat('characters')).toHaveTextContent('15')
    expect(stat('charactersWithoutSpaces')).toHaveTextContent('13')
    expect(stat('sentences')).toHaveTextContent('2')
    expect(stat('lines')).toHaveTextContent('1')
    expect(stat('readingMinutes')).toHaveTextContent('1 minute')
  })
})
