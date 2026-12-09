import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { Stats, StatsTool } from './StatsTool.jsx'
import { ToolError } from './tool-error.js'

const shown = (id) => document.querySelector(`[data-output="${id}"]`)

const counter = {
  fields: [{ id: 'text', type: 'textarea', label: 'Text', default: '', required: true }],
  outputs: [
    { id: 'letters', label: 'Letters' },
    { id: 'share', label: 'Share of vowels', decimals: 1, suffix: '%' },
    { id: 'verdict', label: 'Verdict', wide: true },
  ],
  build({ text }) {
    if (text === 'boom') throw new ToolError('That text cannot be counted.')
    const vowels = (text.match(/[aeiou]/g) ?? []).length
    return {
      letters: text.length,
      share: (vowels / text.length) * 100,
      verdict: vowels > 0 ? 'Has vowels' : 'No vowels',
      parts: [{ text: text.slice(0, 1), mark: 'First letter' }, { text: text.slice(1) }],
      text: text.toUpperCase(),
    }
  },
  examples: [{ values: { text: 'banana' }, includes: { letters: 6 } }],
}

describe('Stats', () => {
  it('shows a dash for every result until there are values', () => {
    renderWithTheme(<Stats outputs={counter.outputs} />)
    expect(screen.getByText('Letters').tagName).toBe('DT')
    for (const { id } of counter.outputs) expect(shown(id)).toHaveTextContent('—')
  })

  it('formats numbers with their decimals and suffix, and shows text as it is', () => {
    const values = { letters: 12345, share: 33.333, verdict: 'Has vowels' }
    renderWithTheme(<Stats outputs={counter.outputs} values={values} />)
    expect(shown('letters')).toHaveTextContent('12,345')
    expect(shown('share')).toHaveTextContent('33.3%')
    expect(shown('verdict')).toHaveTextContent('Has vowels')
  })

  it('gives a sentence a row of its own', () => {
    renderWithTheme(<Stats outputs={counter.outputs} />)
    expect(shown('verdict').parentElement).toHaveStyle({ gridColumn: '1 / -1' })
    expect(shown('letters').parentElement).not.toHaveStyle({ gridColumn: '1 / -1' })
  })
})

describe('StatsTool', () => {
  it('shows only the numbers for a tool that has nothing else', async () => {
    renderWithTheme(<StatsTool tool={counter} />)
    expect(shown('letters')).toHaveTextContent('—')
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(shown('letters')).toHaveTextContent('6'))
    expect(shown('share')).toHaveTextContent('50%')
    expect(document.querySelector('[data-output="highlights"]')).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'In capitals' })).toBeNull()
  })

  it('adds the marked text and the output box when the tool names them', async () => {
    const tool = {
      ...counter,
      highlightsLabel: 'Marked text',
      placeholder: 'The first letter is marked here.',
      outputLabel: 'In capitals',
    }
    renderWithTheme(<StatsTool tool={tool} />)
    expect(screen.getByRole('region', { name: 'Marked text' })).toHaveTextContent(
      'The first letter is marked here.',
    )
    expect(screen.getByRole('textbox', { name: 'In capitals' })).toHaveValue('')

    fireEvent.change(screen.getByRole('textbox', { name: 'Text' }), { target: { value: 'kiwi' } })
    await vi.waitFor(() => expect(shown('letters')).toHaveTextContent('4'))
    expect(document.querySelector('[data-output="highlights"] mark')).toHaveTextContent('k')
    expect(screen.getByRole('textbox', { name: 'In capitals' })).toHaveValue('KIWI')
  })

  it('lets a tool show more below the numbers', async () => {
    renderWithTheme(
      <StatsTool tool={counter}>
        {(result, values) => (
          <p data-output="extra">{result ? `${values.text}: ${result.verdict}` : 'Waiting'}</p>
        )}
      </StatsTool>,
    )
    expect(shown('extra')).toHaveTextContent('Waiting')
    fireEvent.change(screen.getByRole('textbox', { name: 'Text' }), { target: { value: 'xyz' } })
    await vi.waitFor(() => expect(shown('extra')).toHaveTextContent('xyz: No vowels'))
  })

  it('goes back to dashes and shows the message when the tool refuses the input', async () => {
    renderWithTheme(<StatsTool tool={counter} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Text' }), { target: { value: 'boom' } })
    expect(await screen.findByText('That text cannot be counted.')).toBeInTheDocument()
    expect(shown('letters')).toHaveTextContent('—')
  })
})
