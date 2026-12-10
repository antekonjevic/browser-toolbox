import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const stretches = () =>
  [...document.querySelectorAll('[data-chunks]')].map((part) => [
    part.dataset.chunks,
    part.textContent,
  ])
const starts = () =>
  [...document.querySelectorAll('[data-start]')].map((badge) => badge.textContent)
const fill = (value) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Text' }), { target: { value } })

async function retype(name, text) {
  const field = screen.getByRole('textbox', { name })
  await userEvent.clear(field)
  await userEvent.type(field, text)
}

describe('RAG chunking visualizer', () => {
  it('shows nothing until there is a text, then paints the example chunk by chunk', async () => {
    renderWithTheme(<View />)
    expect(result('count')).toHaveTextContent('—')
    expect(result('chunks')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('4'))
    expect(result('average')).toHaveTextContent('109')
    expect(result('smallest')).toHaveTextContent('88')
    expect(result('largest')).toHaveTextContent('118')
    expect(result('repeated')).toHaveTextContent('33.7%')
    expect(screen.getByRole('region', { name: 'The text, chunk by chunk' })).toBe(result('chunks'))
    expect(starts()).toEqual(['1', '2', '3', '4'])
    expect(stretches().map(([chunks]) => chunks)).toEqual(['1', '1 2', '2', '2 3', '3', '', '4'])
    expect(stretches()[1][1]).toBe('A long document is cut into pieces small enough to search.')
    expect(screen.getByText(/Sizes are in characters/)).toBeInTheDocument()
    expect(JSON.parse(screen.getByRole('textbox', { name: 'Chunks as JSON' }).value)).toHaveLength(
      4,
    )
  })

  it('paints chunks by turns, marks what they share and names it', async () => {
    renderWithTheme(<View />)
    fill('abcdefghij')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Cut' }), ['fixed'])
    await retype('Chunk size', '4')
    await retype('Overlap', '1')
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('3'))
    expect(stretches()).toEqual([
      ['1', 'abc'],
      ['1 2', 'd'],
      ['2', 'ef'],
      ['2 3', 'g'],
      ['3', 'hij'],
    ])
    const parts = [...document.querySelectorAll('[data-chunks]')]
    expect(parts[0].className).toMatch(/odd/)
    expect(parts[1].className).toMatch(/shared/)
    expect(parts[2].className).toMatch(/even/)
    expect(parts[0]).toHaveAttribute('title', 'Chunk 1')
    expect(parts[1]).toHaveAttribute('title', 'Chunks 1 and 2')

    await retype('Overlap', '3')
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('7'))
    expect(document.querySelector('[data-chunks="1 2 3 4"]')).toHaveAttribute(
      'title',
      'Chunks 1, 2, 3 and 4',
    )
    await retype('Overlap', '4')
    expect(await screen.findByText(/overlap must be smaller than the chunk size/)).toBeVisible()
  })

  it('measures in words, leaves white space between chunks plain, and draws a long text in part', async () => {
    renderWithTheme(<View />)
    fill('one two\n\nthree four five')
    await userEvent.click(screen.getByRole('radio', { name: 'Words' }))
    await retype('Chunk size', '2')
    await retype('Overlap', '0')
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('3'))
    expect(stretches()).toEqual([
      ['1', 'one two'],
      ['', '\n\n'],
      ['2', 'three four'],
      ['', ' '],
      ['3', 'five'],
    ])
    expect(document.querySelector('[data-chunks=""]')).not.toHaveAttribute('title')
    expect(document.querySelector('[data-chunks=""]').className).toBe('')
    expect(screen.getByText(/Sizes are in words/)).toBeInTheDocument()

    fill(Array.from({ length: 450 }, (_, i) => `w${i}`).join(' '))
    await retype('Chunk size', '1')
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('450'))
    expect(starts()).toHaveLength(400)
    expect(result('chunks')).toHaveTextContent('…and 50 more chunks. The JSON below has them all.')
    expect(JSON.parse(screen.getByRole('textbox', { name: 'Chunks as JSON' }).value)).toHaveLength(
      450,
    )
  })
})
