import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { compareTexts } from '#lib/text/diff.js'
import { renderWithTheme } from '../../tests/render.jsx'
import { Comparison } from './Comparison.jsx'

const rows = (type) =>
  [...document.querySelectorAll(`[data-type="${type}"]`)].map((row) => row.textContent)

describe('Comparison', () => {
  it('shows nothing but an empty summary until there is a result', () => {
    renderWithTheme(<Comparison />)
    expect(document.querySelector('[data-output="summary"]')).toBeEmptyDOMElement()
    expect(screen.queryByRole('region', { name: 'Comparison' })).toBeNull()
  })

  it('draws removed, added and unchanged lines with their numbers and signs', () => {
    renderWithTheme(<Comparison result={compareTexts('milk\n2 apples', 'milk\n3 apples\ntea')} />)
    expect(document.querySelector('[data-output="summary"]')).toHaveTextContent(
      '1 line removed, 2 lines added, 1 line unchanged.',
    )
    expect(rows('same')).toEqual(['11milk'])
    expect(rows('removed')).toEqual(['2\u{2212}2 apples'])
    expect(rows('added')).toEqual(['2+3 apples', '3+tea'])
    expect(document.querySelector('del span')).toHaveTextContent('2')
    expect(document.querySelector('ins span')).toHaveTextContent('3')
    expect(screen.getByRole('img', { name: 'Removed' })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: 'Added' })).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Copy the comparison as text' })).toBeEnabled()
  })

  it('counts folded lines, and leaves out the comparison when nothing differs', () => {
    const lines = Array.from({ length: 9 }, (_, i) => `line ${i + 1}`)
    const { unmount } = renderWithTheme(
      <Comparison
        result={compareTexts(lines.join('\n'), ['new', ...lines].join('\n'), { changesOnly: true })}
      />,
    )
    expect(screen.getByRole('region', { name: 'Comparison' })).toHaveTextContent(
      '6 unchanged lines',
    )
    unmount()
    renderWithTheme(<Comparison result={compareTexts('same', 'same')} />)
    expect(screen.queryByRole('region', { name: 'Comparison' })).toBeNull()
    expect(document.querySelector('[data-output="summary"]')).toHaveTextContent(
      'The two texts are the same.',
    )
  })

  it('says when the texts could not be lined up, and draws a very long one in part', () => {
    const many = Array.from({ length: 2100 }, (_, i) => `a${i}`).join('\n')
    renderWithTheme(<Comparison result={compareTexts(many, 'b')} />)
    expect(screen.getByText(/too little in common to line up/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Comparison' })).toHaveTextContent(
      '…and 101 more lines. Copy the comparison to see them all.',
    )
  })
})
