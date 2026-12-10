import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const rows = (type) =>
  [...document.querySelectorAll(`[data-type="${type}"]`)].map((row) => row.textContent)
const fill = (label, value) =>
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } })

describe('prompt diff', () => {
  it('compares the example: lines, lengths and placeholders', async () => {
    renderWithTheme(<View />)
    expect(result('words')).toHaveTextContent('—')
    expect(result('summary')).toBeEmptyDOMElement()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() =>
      expect(result('summary')).toHaveTextContent(
        '2 lines removed, 3 lines added, 4 lines unchanged.',
      ),
    )
    expect(result('words')).toHaveTextContent('17 \u{2192} 28 (+11)')
    expect(result('characters')).toHaveTextContent('114 \u{2192} 166 (+52)')
    expect(result('lines')).toHaveTextContent('6 \u{2192} 7 (+1)')
    expect(result('placeholders')).toHaveTextContent(
      'Removed: {{tone}}. In both: {{product}}, {question}.',
    )
    expect(rows('removed')).toEqual([
      '3\u{2212}Answer in a {{tone}} tone.',
      '4\u{2212}Keep answers short.',
    ])
    expect(rows('added')).toHaveLength(3)
    // The words that differ inside a changed line are marked.
    expect([...document.querySelectorAll('ins span')].map((part) => part.textContent)).toContain(
      'under 100 words',
    )
    expect(screen.getByRole('button', { name: 'Copy the comparison as text' })).toBeEnabled()
  })

  it('says when the prompts are the same, and folds unchanged lines', async () => {
    renderWithTheme(<View />)
    const lines = Array.from({ length: 12 }, (_, i) => `Rule ${i + 1}`)
    fill('Original prompt', lines.join('\n'))
    fill('Changed prompt', `${lines.join('\n')} `)
    await vi.waitFor(() => expect(rows('removed')).toHaveLength(1))
    await userEvent.click(
      screen.getByRole('switch', { name: 'Ignore spaces at line ends and repeated spaces' }),
    )
    await vi.waitFor(() =>
      expect(result('summary')).toHaveTextContent('The two prompts are the same.'),
    )
    expect(result('characters')).toHaveTextContent('86 \u{2192} 87 (+1)')
    expect(result('words')).toHaveTextContent('24 \u{2192} 24 (the same)')
    expect(screen.queryByRole('region', { name: 'Comparison' })).toBeNull()

    fill('Changed prompt', lines.map((line) => (line === 'Rule 6' ? 'Rule six' : line)).join('\n'))
    await vi.waitFor(() => expect(rows('same')).toHaveLength(11))
    await userEvent.click(
      screen.getByRole('switch', { name: 'Hide unchanged lines, except 3 around each change' }),
    )
    await vi.waitFor(() => expect(rows('same')).toHaveLength(6))
    expect(screen.getByRole('region', { name: 'Comparison' })).toHaveTextContent(
      '2 unchanged lines',
    )
  })
})
