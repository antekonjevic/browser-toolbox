import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { SwatchTool } from './SwatchTool.jsx'

describe('SwatchTool', () => {
  const tool = {
    fields: [{ id: 'count', type: 'number', label: 'Count', default: 2, min: 1, integer: true }],
    outputLabel: 'Colors as text',
    build: ({ count }) => {
      const colors = ['#ff0000', '#00ff00', '#0000ff'].slice(0, count)
      return {
        colors: colors.map((color, at) => ({ color, label: `c${at}` })),
        text: colors.join('\n'),
      }
    },
    examples: [{ values: { count: 3 }, includes: { text: '#ff0000\n#00ff00\n#0000ff' } }],
  }

  it('shows the colors a form makes, and their text to copy', async () => {
    renderWithTheme(<SwatchTool tool={tool} />)
    expect(await screen.findByDisplayValue(/#ff0000\s#00ff00/)).toBe(
      screen.getByRole('textbox', { name: 'Colors as text' }),
    )
    expect(screen.getAllByRole('img').map((swatch) => swatch.dataset.color)).toEqual([
      '#ff0000',
      '#00ff00',
    ])
    expect(screen.getByRole('img', { name: 'c1' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await screen.findByDisplayValue(/#0000ff/)
    expect(screen.getAllByRole('img')).toHaveLength(3)
  })

  it('shows no colors while the form is not filled in', async () => {
    renderWithTheme(<SwatchTool tool={tool} />)
    await screen.findByDisplayValue(/#ff0000/)
    await userEvent.clear(screen.getByRole('textbox', { name: 'Count' }))
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(screen.getByRole('textbox', { name: 'Colors as text' })).toHaveValue('')
  })
})
