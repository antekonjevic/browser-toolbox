import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import WordSearchGenerator from './View.jsx'
import { examples } from './tool.js'

const sheet = () => screen.getByRole('region', { name: 'Word search' })
const letters = () =>
  within(sheet())
    .getAllByRole('row')
    .map((row) => [...row.cells].map((cell) => cell.textContent).join(' '))
    .join('\n')
const answers = () => sheet().querySelectorAll('td[data-answer]')
const printed = () => document.querySelector('body > [data-print-root]')

describe('WordSearchGenerator', () => {
  it('waits for words, then shows the puzzle and its word list', async () => {
    renderWithTheme(<WordSearchGenerator />)
    expect(screen.queryByRole('region', { name: 'Word search' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const [{ includes }] = examples
    await vi.waitFor(() => expect(letters()).toBe(includes.text.split('\n\n')[0]))
    expect(within(sheet()).getByRole('heading', { level: 2 })).toHaveTextContent('Pets')
    const list = within(sheet()).getByRole('list', { name: 'Words to find' })
    expect([...list.children].map((item) => item.textContent)).toEqual(includes.words)
    expect(screen.getByRole('button', { name: 'Copy puzzle' })).toBeEnabled()
    await vi.waitFor(() => expect(printed()).not.toBeNull())
    expect(printed().querySelector('style').textContent).toContain('size: A4 portrait')
    expect(printed().querySelectorAll('td')).toHaveLength(100)
  })

  it('marks the answers on request, in the same puzzle', async () => {
    renderWithTheme(<WordSearchGenerator />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(sheet()).toBeInTheDocument())
    const before = letters()
    expect(answers()).toHaveLength(0)
    await userEvent.click(screen.getByRole('switch', { name: 'Show the answers' }))
    // 9 + 6 + 5 + 4 + 3 + 3 letters, of which bird and guinea pig share none.
    expect(answers()).toHaveLength(30)
    expect(letters()).toBe(before)
    await vi.waitFor(() => expect(printed()).not.toBeNull())
    expect(printed().querySelectorAll('td[data-answer]')).toHaveLength(30)
  })

  it('shuffles again, and says when the words do not fit', async () => {
    renderWithTheme(<WordSearchGenerator />)
    const words = screen.getByRole('textbox', { name: 'Words (one per line)' })
    await userEvent.type(words, 'alpha{Enter}beta{Enter}gamma{Enter}delta')
    await vi.waitFor(() => expect(sheet()).toBeInTheDocument())
    expect(within(sheet()).queryByRole('heading')).toBeNull()
    const first = letters()
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle again' }))
    await vi.waitFor(() => expect(letters()).not.toBe(first))

    await userEvent.type(words, '{Enter}extraordinarily')
    expect(
      await screen.findByText(/has 15 letters and does not fit a grid of 12 by 12/),
    ).toBeVisible()
  })
})
