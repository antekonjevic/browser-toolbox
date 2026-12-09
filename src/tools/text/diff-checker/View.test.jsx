import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DiffChecker from './View.jsx'

const summary = () => document.querySelector('[data-output="summary"]')
const rows = (type) =>
  [...document.querySelectorAll(`[data-type="${type}"]`)].map((row) => row.textContent)
const fill = (label, value) =>
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } })

describe('DiffChecker', () => {
  it('shows removed, added and changed lines with their numbers', async () => {
    renderWithTheme(<DiffChecker />)
    expect(summary()).toBeEmptyDOMElement()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent('2 lines removed, 2 lines added, 4 lines unchanged.'),
    )
    expect(rows('removed')).toEqual(['4−bread', '5−2 apples'])
    expect(rows('added')).toEqual(['4+3 green apples', '6+tea'])
    expect(rows('same')).toHaveLength(4)
    // The words that differ inside a changed line are marked.
    expect([...document.querySelectorAll('del span')].map((part) => part.textContent)).toEqual([
      '2',
    ])
    expect([...document.querySelectorAll('ins span')].map((part) => part.textContent)).toEqual([
      '3 green',
    ])
    expect(screen.getAllByRole('img', { name: 'Removed' })).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Copy the comparison as text' })).toBeEnabled()
  })

  it('says when nothing differs, and folds long unchanged stretches', async () => {
    renderWithTheme(<DiffChecker />)
    const lines = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`)
    fill('Original text', lines.join('\n'))
    fill('Changed text', lines.join('\n'))
    await vi.waitFor(() => expect(summary()).toHaveTextContent('The two texts are the same.'))
    expect(screen.queryByRole('region', { name: 'Comparison' })).toBeNull()

    fill('Changed text', lines.map((line) => (line === 'line 6' ? 'line six' : line)).join('\n'))
    await vi.waitFor(() => expect(rows('same')).toHaveLength(11))
    await userEvent.click(
      screen.getByRole('switch', { name: 'Hide unchanged lines, except 3 around each change' }),
    )
    await vi.waitFor(() => expect(rows('same')).toHaveLength(6))
    const comparison = screen.getByRole('region', { name: 'Comparison' })
    expect(comparison).toHaveTextContent('2 unchanged lines')
    expect(comparison).toHaveTextContent('3 unchanged lines')

    fill('Changed text', lines.map((line) => (line === 'line 5' ? 'line five' : line)).join('\n'))
    await vi.waitFor(() => expect(comparison).toHaveTextContent('1 unchanged line'))
    expect(comparison).not.toHaveTextContent('1 unchanged lines')
    expect(comparison).toHaveTextContent('4 unchanged lines')
  })

  it('draws a very long comparison in part, and says when texts have nothing in common', async () => {
    renderWithTheme(<DiffChecker />)
    fill('Original text', Array.from({ length: 1100 }, (_, i) => `old ${i}`).join('\n'))
    fill('Changed text', Array.from({ length: 1100 }, (_, i) => `new ${i}`).join('\n'))
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent('1100 lines removed, 1100 lines added'),
    )
    expect(screen.getByText(/too little in common to line up/)).toBeInTheDocument()
    expect(document.querySelectorAll('[data-type]')).toHaveLength(2000)
    expect(screen.getByText(/and 200 more lines/)).toBeInTheDocument()
  })
})
