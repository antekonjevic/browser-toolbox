import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { WindowTool } from './WindowTool.jsx'

const tool = {
  hint: 'Read from your browser.',
  outputLabel: 'To copy',
  outputs: [
    { id: 'width', label: 'Width' },
    { id: 'ratio', label: 'Pixel ratio' },
  ],
  describe: ({ innerWidth, ratio }) => ({
    width: `${innerWidth} px`,
    ratio: String(ratio),
    text: `Width: ${innerWidth}\nRatio: ${ratio}`,
  }),
}
const shown = (id) => document.querySelector(`[data-output="${id}"]`)

describe('WindowTool', () => {
  const real = {
    matchMedia: window.matchMedia,
    innerWidth: window.innerWidth,
    ratio: window.devicePixelRatio,
  }
  let queries

  beforeEach(() => {
    queries = []
    window.matchMedia = (media) => {
      const query = { media, listeners: new Set() }
      query.addEventListener = (_, listener) => query.listeners.add(listener)
      query.removeEventListener = (_, listener) => query.listeners.delete(listener)
      // The theme asks about the color scheme through the same function.
      if (media.startsWith('(resolution')) queries.push(query)
      return query
    }
    window.innerWidth = 1024
    window.devicePixelRatio = 1
  })

  afterEach(() => {
    window.matchMedia = real.matchMedia
    window.innerWidth = real.innerWidth
    window.devicePixelRatio = real.ratio
    delete window.visualViewport
  })

  it('shows what the window says', () => {
    renderWithTheme(<WindowTool tool={tool} />)
    expect(screen.getByText('Read from your browser.')).toBeInTheDocument()
    expect(shown('width')).toHaveTextContent('1024 px')
    expect(shown('ratio')).toHaveTextContent('1')
    expect(screen.getByRole('textbox', { name: 'To copy' })).toHaveValue('Width: 1024\nRatio: 1')
  })

  it('follows the window as it is resized', () => {
    renderWithTheme(<WindowTool tool={tool} />)
    window.innerWidth = 800
    fireEvent(window, new Event('resize'))
    expect(shown('width')).toHaveTextContent('800 px')
  })

  it('follows the pixel ratio, each time it changes', () => {
    renderWithTheme(<WindowTool tool={tool} />)
    expect(queries.at(-1).media).toBe('(resolution: 1dppx)')
    window.devicePixelRatio = 2
    act(() => queries.at(-1).listeners.forEach((listener) => listener()))
    expect(shown('ratio')).toHaveTextContent('2')
    expect(queries.at(-1).media).toBe('(resolution: 2dppx)')
    // The query for the old ratio is let go.
    expect(queries.at(-2).listeners.size).toBe(0)

    window.devicePixelRatio = 1.5
    act(() => queries.at(-1).listeners.forEach((listener) => listener()))
    expect(shown('ratio')).toHaveTextContent('1.5')
  })

  it('follows a pinch and a turn of the device where the browser tells', () => {
    const viewport = { scale: 1, addEventListener: vi.fn(), removeEventListener: vi.fn() }
    const orientation = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    window.visualViewport = viewport
    Object.defineProperty(window.screen, 'orientation', { value: orientation, configurable: true })
    const { unmount } = renderWithTheme(<WindowTool tool={tool} />)
    expect(viewport.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(orientation.addEventListener).toHaveBeenCalledWith('change', expect.any(Function))
    window.innerWidth = 500
    act(() => orientation.addEventListener.mock.calls[0][1]())
    expect(shown('width')).toHaveTextContent('500 px')

    unmount()
    expect(viewport.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(orientation.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
    expect(queries.at(-1).listeners.size).toBe(0)
    delete window.screen.orientation
  })
})
