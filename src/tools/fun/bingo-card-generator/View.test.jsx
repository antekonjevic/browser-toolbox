import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import BingoCardGenerator from './View.jsx'
import { examples } from './tool.js'

const sheet = () => screen.getByRole('region', { name: 'Bingo cards' })
const cards = () => within(sheet()).getAllByRole('table')
const squares = (card) => [...card.querySelectorAll('td')].map((cell) => cell.textContent)
const printed = () => document.querySelector('body > [data-print-root]')

describe('BingoCardGenerator', () => {
  it('shows four number cards on load, and new ones on request', async () => {
    renderWithTheme(<BingoCardGenerator />)
    await vi.waitFor(() => expect(cards()).toHaveLength(4))
    const [first] = cards()
    expect(first).toHaveAccessibleName('Card 1')
    expect(first.querySelector('caption')).toHaveTextContent('BINGO')
    expect([...first.querySelectorAll('th')].map((cell) => cell.textContent).join('')).toBe('BINGO')
    expect(squares(first)).toHaveLength(25)
    expect(squares(first)[12]).toBe('FREE')
    expect(screen.queryByRole('textbox', { name: 'Words (one per line)' })).toBeNull()
    await vi.waitFor(() => expect(printed()).not.toBeNull())
    expect(printed().querySelectorAll('table')).toHaveLength(4)

    const before = squares(first).join()
    await userEvent.click(screen.getByRole('button', { name: 'New cards' }))
    await vi.waitFor(() => expect(squares(cards()[0]).join()).not.toBe(before))
  })

  it('shows the example card', async () => {
    renderWithTheme(<BingoCardGenerator />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(cards()).toHaveLength(1))
    expect(squares(cards()[0])).toEqual(examples[0].output.cards[0].flat())
    expect(screen.getByRole('button', { name: 'Copy cards' })).toBeEnabled()
  })

  it('fills cards with words once there are enough of them', async () => {
    renderWithTheme(<BingoCardGenerator />)
    await userEvent.click(screen.getByText('Your words'))
    expect(screen.queryByRole('region', { name: 'Bingo cards' })).toBeNull()
    const words = screen.getByRole('textbox', { name: 'Words (one per line)' })
    await userEvent.click(words)
    await userEvent.paste('cake\ngifts\nballoons')
    expect(
      await screen.findByText(
        'A card has 24 squares to fill; the list has 3 words. Add more, one per line.',
      ),
    ).toBeVisible()

    await userEvent.clear(words)
    await userEvent.paste(Array.from({ length: 24 }, (_, i) => `thing ${i}`).join('\n'))
    const title = screen.getByRole('textbox', { name: 'Title' })
    await userEvent.clear(title)
    await vi.waitFor(() => expect(cards()).toHaveLength(4))
    const [first] = cards()
    expect(first.querySelector('caption')).toBeNull()
    expect(first.querySelector('th')).toBeNull()
    expect(squares(first)[12]).toBe('FREE')
    expect(new Set(squares(first)).size).toBe(25)
  })
})
