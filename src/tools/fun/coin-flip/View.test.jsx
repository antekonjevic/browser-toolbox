import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import CoinFlip from './View.jsx'

const result = () => document.querySelector('[data-output="result"]')
const sequence = () => document.querySelector('[data-output="sequence"]')

describe('CoinFlip', () => {
  it('flips one coin on load', async () => {
    renderWithTheme(<CoinFlip />)
    await vi.waitFor(() => expect(result()).toHaveTextContent(/^(Heads|Tails)$/))
    expect(sequence()).toBeNull()
  })

  it('counts heads and tails of many coins, and flips again', async () => {
    renderWithTheme(<CoinFlip />)
    const count = screen.getByRole('textbox', { name: 'Number of coins' })
    await userEvent.clear(count)
    await userEvent.type(count, '60')
    await vi.waitFor(() => expect(result()).toHaveTextContent(/^\d+ heads, \d+ tails$/))
    const [heads, tails] = result().textContent.match(/\d+/g).map(Number)
    expect(heads + tails).toBe(60)
    expect(
      sequence()
        .textContent.split(' ')
        .filter((flip) => flip === 'H'),
    ).toHaveLength(heads)

    const first = sequence().textContent
    await userEvent.click(screen.getByRole('button', { name: 'Flip again' }))
    await vi.waitFor(() => expect(sequence().textContent).not.toBe(first))
  })
})
