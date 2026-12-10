import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import MazeGenerator from './View.jsx'

const preview = () => within(screen.getByRole('region', { name: 'Maze' })).getByRole('img')
const drawn = () => decodeURIComponent(preview().src)
const printed = () => document.querySelector('body > [data-print-root]')

describe('MazeGenerator', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete URL.createObjectURL
    delete URL.revokeObjectURL
  })

  it('draws a maze, and another one on request', async () => {
    renderWithTheme(<MazeGenerator />)
    await vi.waitFor(() => expect(preview()).toHaveAttribute('alt', 'Maze of 20 by 14 cells'))
    expect(drawn()).toContain('viewBox="0 0 420 300"')
    expect(printed().querySelector('style').textContent).toContain('size: A4 landscape')
    const first = drawn()
    await userEvent.click(screen.getByRole('button', { name: 'New maze' }))
    await vi.waitFor(() => expect(drawn()).not.toBe(first))
  })

  it('shows the way through the same maze', async () => {
    renderWithTheme(<MazeGenerator />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() =>
      expect(document.querySelector('[data-output="steps"]')).toHaveTextContent(
        'The way through passes 147 cells.',
      ),
    )
    const plain = drawn()
    expect(plain).not.toContain('#d6336c')
    await userEvent.click(screen.getByRole('switch', { name: 'Show the solution' }))
    expect(preview()).toHaveAttribute(
      'alt',
      'Maze of 20 by 14 cells, with the way through drawn in',
    )
    expect(drawn().replace(/<path [^>]*#d6336c[^>]*>/, '')).toBe(plain)
    expect(printed().querySelector('img').src).toBe(preview().src)
  })

  it('turns the paper for a tall maze', async () => {
    renderWithTheme(<MazeGenerator />)
    const columns = screen.getByRole('textbox', { name: 'Columns' })
    await userEvent.clear(columns)
    await userEvent.type(columns, '5')
    await vi.waitFor(() => expect(preview()).toHaveAttribute('alt', 'Maze of 5 by 14 cells'))
    expect(printed().querySelector('style').textContent).toContain('size: A4 portrait')
  })

  it('saves the maze as SVG, with the solution when it is shown', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
    const names = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      names.push(this.download)
    })
    renderWithTheme(<MazeGenerator />)
    await userEvent.click(await screen.findByRole('button', { name: 'Download SVG' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Show the solution' }))
    await userEvent.click(screen.getByRole('button', { name: 'Download SVG' }))
    expect(names).toEqual(['maze-20x14.svg', 'maze-20x14-solved.svg'])
    const [blob] = URL.createObjectURL.mock.calls[1]
    expect(await blob.text()).toContain('#d6336c')
  })
})
