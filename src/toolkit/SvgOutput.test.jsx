import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { SvgOutput, svgToPng } from './SvgOutput.jsx'

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 5" width="20" height="10"/>'

/** Stands in for the parts of the browser jsdom leaves out: image decoding, canvas, downloads. */
function mockBrowser() {
  const drawn = []
  const saved = []
  HTMLImageElement.prototype.decode = vi.fn(async () => {})
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () {
    return { drawImage: (image, ...box) => drawn.push({ src: image.src, box, canvas: this }) }
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (done, type) {
    done(new Blob([`${this.width}x${this.height}`], { type }))
  })
  URL.createObjectURL = vi.fn(() => 'blob:mock')
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
    saved.push({ name: this.download, blob: URL.createObjectURL.mock.lastCall[0] })
  })
  return { drawn, saved }
}

describe('SvgOutput', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete HTMLImageElement.prototype.decode
    delete URL.createObjectURL
    delete URL.revokeObjectURL
  })

  it('waits for an image', () => {
    renderWithTheme(<SvgOutput name="icon" alt="" png={[{ label: 'PNG', scale: 1 }]} />)
    expect(screen.getByText('The image appears here.')).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
    for (const name of ['Download SVG', 'PNG', 'Copy SVG']) {
      expect(screen.getByRole('button', { name })).toBeDisabled()
    }
  })

  it('shows the image without putting its markup in the page', () => {
    renderWithTheme(
      <SvgOutput svg={SVG} name="icon" alt="An icon" width={96}>
        <button>More</button>
      </SvgOutput>,
    )
    const image = screen.getByRole('img', { name: 'An icon' })
    expect(decodeURIComponent(image.src)).toBe(`data:image/svg+xml,${SVG}`)
    expect(image.style.width).toBe('96px')
    expect(document.querySelector('svg[viewBox="0 0 10 5"]')).toBeNull()
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument()
  })

  it('saves the SVG, and PNGs at a fixed size or a multiple of its own', async () => {
    const { drawn, saved } = mockBrowser()
    const png = [
      { label: 'PNG 32 px', width: 32, height: 32, suffix: '-32' },
      { label: 'PNG at 3×', scale: 3 },
    ]
    renderWithTheme(<SvgOutput svg={SVG} name="icon" alt="An icon" png={png} />)

    await userEvent.click(screen.getByRole('button', { name: 'Download SVG' }))
    expect(saved[0].name).toBe('icon.svg')
    expect(saved[0].blob.type).toBe('image/svg+xml')
    expect(await saved[0].blob.text()).toBe(SVG)

    await userEvent.click(screen.getByRole('button', { name: 'PNG 32 px' }))
    await vi.waitFor(() => expect(saved).toHaveLength(2))
    expect(saved[1].name).toBe('icon-32.png')
    expect(await saved[1].blob.text()).toBe('32x32')

    await userEvent.click(screen.getByRole('button', { name: 'PNG at 3×' }))
    await vi.waitFor(() => expect(saved).toHaveLength(3))
    expect(saved[2].name).toBe('icon.png')
    expect(saved[2].blob.type).toBe('image/png')
    expect(await saved[2].blob.text()).toBe('60x30')
    expect(drawn[1].box).toEqual([0, 0, 60, 30])
    expect(decodeURIComponent(drawn[1].src)).toContain(SVG)
  })

  it('draws an SVG into a PNG of the size asked for', async () => {
    mockBrowser()
    const blob = await svgToPng(SVG, 7, 9)
    expect(blob.type).toBe('image/png')
    expect(await blob.text()).toBe('7x9')
  })
})
