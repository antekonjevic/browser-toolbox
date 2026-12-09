import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import GraphPaperGenerator from './View.jsx'

const sheet = () => screen.getByRole('region', { name: 'Graph paper' })
const preview = () => within(sheet()).getByRole('img')
const printed = () => document.querySelector('body > [data-print-root]')

describe('GraphPaperGenerator', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete URL.createObjectURL
    delete URL.revokeObjectURL
  })

  it('shows a small picture of the sheet and prints the sheet itself', async () => {
    renderWithTheme(<GraphPaperGenerator />)
    await vi.waitFor(() =>
      expect(preview()).toHaveAttribute('alt', 'Graph paper: Squares of 5 mm on A4, portrait'),
    )
    expect(decodeURIComponent(preview().src)).toContain('viewBox="0 0 190 276"')
    await vi.waitFor(() => expect(printed()).not.toBeNull())
    expect(printed().querySelector('style').textContent).toBe(
      '@page { size: A4 portrait; margin: 10mm; }',
    )
    expect(printed().querySelector('img').src).toBe(preview().src)
  })

  it('follows the form', async () => {
    renderWithTheme(<GraphPaperGenerator />)
    expect(screen.getByRole('textbox', { name: /Heavier line every/ })).toBeInTheDocument()
    await userEvent.click(screen.getByText('Dots'))
    await userEvent.click(screen.getByText('Landscape'))
    await vi.waitFor(() =>
      expect(preview()).toHaveAttribute('alt', 'Graph paper: Dots of 5 mm on A4, landscape'),
    )
    expect(decodeURIComponent(preview().src)).toContain('stroke-dasharray="0 5"')
    expect(screen.queryByRole('textbox', { name: /Heavier line every/ })).toBeNull()
    expect(printed().querySelector('style').textContent).toContain('size: A4 landscape')

    const spacing = screen.getByRole('textbox', { name: 'Spacing in mm' })
    await userEvent.clear(spacing)
    await userEvent.type(spacing, '80')
    expect(await screen.findByText('Enter a number from 1 to 50.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Graph paper' })).toBeNull()
  })

  it('saves the sheet as SVG', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
    let name
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      name = this.download
    })
    renderWithTheme(<GraphPaperGenerator />)
    await userEvent.click(await screen.findByRole('button', { name: 'Download SVG' }))
    expect(name).toBe('graph-paper-squares-5mm.svg')
    const [blob] = URL.createObjectURL.mock.calls[0]
    expect(await blob.text()).toContain('width="190mm" height="276mm"')
  })
})
