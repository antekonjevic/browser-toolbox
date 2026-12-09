import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { Highlights } from './Highlights.jsx'

describe('Highlights', () => {
  it('shows the placeholder until there are parts', () => {
    renderWithTheme(<Highlights label="Checked text" placeholder="Nothing yet." />)
    expect(screen.getByRole('region', { name: 'Checked text' })).toHaveTextContent('Nothing yet.')
    expect(document.querySelector('[data-output="highlights"]')).toBeNull()
  })

  it('marks parts, says what they are, and shows added signs fainter', () => {
    const parts = [
      { text: 'It ' },
      { text: 'was done', mark: 'Passive voice' },
      { text: '·', soft: true },
      { text: 'late.\nNext line' },
    ]
    renderWithTheme(<Highlights label="Checked text" parts={parts} placeholder="Nothing yet." />)
    const region = screen.getByRole('region', { name: 'Checked text' })
    expect(region).not.toHaveTextContent('Nothing yet.')
    // Reachable by keyboard, because a long text scrolls.
    expect(region).toHaveAttribute('tabindex', '0')
    const shown = document.querySelector('[data-output="highlights"]')
    expect(shown.textContent).toBe('It was done·late.\nNext line')
    const marks = shown.querySelectorAll('mark')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveTextContent('was done')
    expect(marks[0]).toHaveAttribute('title', 'Passive voice')
    expect(screen.getByText('·').tagName).toBe('SPAN')
  })

  it('gives every instance its own label', () => {
    renderWithTheme(
      <>
        <Highlights label="First" parts={[{ text: 'a' }]} />
        <Highlights label="Second" parts={[{ text: 'b' }]} />
      </>,
    )
    expect(screen.getByRole('region', { name: 'First' })).toHaveTextContent('a')
    expect(screen.getByRole('region', { name: 'Second' })).toHaveTextContent('b')
  })
})
