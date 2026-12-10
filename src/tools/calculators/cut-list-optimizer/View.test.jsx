import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const plan = () => screen.getByRole('textbox', { name: 'Cutting plan' })
const rows = () => document.querySelectorAll('[data-row]')
const pieces = (row) =>
  [...rows()[row - 1].querySelectorAll('[data-piece]')].map((piece) => piece.dataset.piece)

async function retype(name, text) {
  const field = screen.getByRole('textbox', { name })
  await userEvent.clear(field)
  if (text) await userEvent.type(field, text)
}

describe('cut list optimizer', () => {
  it('lays out the pieces it starts with, in words and as a drawing', async () => {
    renderWithTheme(<View />)
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('4'))
    expect(result('used')).toHaveTextContent('94.8%')
    expect(result('offcuts')).toHaveTextContent('455')
    expect(result('verdict')).toHaveTextContent('The fewest stock pieces possible.')
    expect(plan().value.split('\n')).toEqual([
      '1 \u{d7} stock: 1150 side, 1150 side (offcut 94)',
      '2 \u{d7} stock: 800 shelf, 800 shelf, 450 rail, 300 (offcut 38)',
      '1 \u{d7} stock: 450 rail, 450 rail, 450 rail, 450 rail, 300 (offcut 285)',
    ])
    expect(
      screen.getByRole('img', {
        name: 'The cutting plan as a drawing: 4 stock pieces, cut in 3 different ways',
      }),
    ).toBeInTheDocument()
    expect(rows()).toHaveLength(3)
    expect(pieces(1)).toEqual(['1150', '1150'])
    expect(pieces(2)).toEqual(['800', '800', '450', '300'])
    expect(rows()[1].querySelector('text')).toHaveTextContent('2 \u{d7}')
  })

  it('draws the pieces to scale and numbers those with room', async () => {
    renderWithTheme(<View />)
    await retype('Pieces to cut', '1200{Enter}20 x 3')
    await retype('Width of the cut (kerf)', '0')
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('1'))
    const [long, short] = rows()[0].querySelectorAll('[data-piece]')
    expect(Number(long.querySelector('rect').getAttribute('width'))).toBeCloseTo(278, 5)
    expect(Number(short.querySelector('rect').getAttribute('width'))).toBeCloseTo(278 / 60, 5)
    expect(long.querySelector('text')).toHaveTextContent('1200')
    expect(short.querySelector('text')).toBeNull()
  })

  it('follows the stock length and reports a piece that is too long', async () => {
    renderWithTheme(<View />)
    await retype('Length of a stock piece', '1000')
    expect(
      await screen.findByText('Line 1: a piece of 1150 is longer than a stock piece (1000).'),
    ).toBeInTheDocument()
    expect(document.querySelector('[data-output="diagram"]')).toBeNull()
    await retype('Length of a stock piece', '1200')
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('9'))
  })

  it('draws at most forty ways of cutting and says so', async () => {
    renderWithTheme(<View />)
    const lines = Array.from({ length: 45 }, (_, index) => 1300 + index * 20)
    await userEvent.clear(screen.getByRole('textbox', { name: 'Pieces to cut' }))
    await userEvent.click(screen.getByRole('textbox', { name: 'Pieces to cut' }))
    await userEvent.paste(lines.join('\n'))
    await vi.waitFor(() => expect(result('count')).toHaveTextContent('45'))
    expect(rows()).toHaveLength(40)
    expect(screen.getByText(/The first 40 of 45 ways of cutting\./)).toBeInTheDocument()
  })
})
