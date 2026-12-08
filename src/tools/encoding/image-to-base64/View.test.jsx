import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import ImageToBase64 from './View.jsx'

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR42mN4EckDQQxwFgBTSAfP83pkoQAAAABJRU5ErkJggg=='
const png = new File([Uint8Array.from(atob(PNG_BASE64), (c) => c.charCodeAt(0))], 'dot.png', {
  type: 'image/png',
})
const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const output = () => screen.queryByRole('textbox', { name: 'Output' })

describe('ImageToBase64', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the image as a data URI, in each format', async () => {
    renderWithTheme(<ImageToBase64 />)
    expect(output()).toBeNull()
    choose(png)
    expect(await screen.findByRole('img', { name: 'Preview of dot.png' })).toBeInTheDocument()
    expect(output()).toHaveValue(`data:image/png;base64,${PNG_BASE64}`)
    expect(document.querySelector('[data-output="info"]')).toHaveTextContent(
      'dot.png73 bytes, 100 bytes as Base64',
    )

    fireEvent.change(screen.getByRole('combobox', { name: 'Output format' }), {
      target: { value: 'html' },
    })
    expect(output()).toHaveValue(`<img src="data:image/png;base64,${PNG_BASE64}" alt="dot">`)
  })

  it('shows the size in pixels once the preview has loaded', async () => {
    renderWithTheme(<ImageToBase64 />)
    choose(png)
    const preview = await screen.findByRole('img', { name: 'Preview of dot.png' })
    Object.defineProperties(preview, { naturalWidth: { value: 3 }, naturalHeight: { value: 2 } })
    fireEvent.load(preview)
    expect(screen.getByText('3 × 2 pixels')).toBeInTheDocument()
  })

  it('explains files it refuses, and replaces the previous image', async () => {
    renderWithTheme(<ImageToBase64 />)
    choose(png)
    await screen.findByRole('img')
    choose(new File(['x'], 'notes.txt', { type: 'text/plain' }))
    expect(
      await screen.findByText(/This file is not an image \(its type is text\/plain\)/),
    ).toBeInTheDocument()
    expect(output()).toBeNull()
  })

  it('takes a pasted image', async () => {
    renderWithTheme(<ImageToBase64 />)
    fireEvent.paste(document, { clipboardData: { files: [png] } })
    expect(await screen.findByRole('img', { name: 'Preview of dot.png' })).toBeInTheDocument()
  })

  it('keeps only the latest of two files read at once', async () => {
    renderWithTheme(<ImageToBase64 />)
    let finishSlow
    const slow = new File(['x'], 'slow.png', { type: 'image/png' })
    slow.arrayBuffer = () => new Promise((resolve) => (finishSlow = resolve))
    choose(slow)
    choose(png)
    await screen.findByRole('img', { name: 'Preview of dot.png' })
    finishSlow(new ArrayBuffer(1))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.getByRole('img', { name: 'Preview of dot.png' })).toBeInTheDocument()
  })

  it('ignores a stale failure, and reports unexpected errors', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    renderWithTheme(<ImageToBase64 />)
    let failSlow
    const slow = new File(['x'], 'slow.png', { type: 'image/png' })
    slow.arrayBuffer = () => new Promise((_, reject) => (failSlow = reject))
    choose(slow)
    choose(png)
    await screen.findByRole('img', { name: 'Preview of dot.png' })
    failSlow(new Error('stale'))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(consoleError).not.toHaveBeenCalled()

    const broken = new File(['x'], 'broken.png', { type: 'image/png' })
    broken.arrayBuffer = () => Promise.reject(new Error('disk on fire'))
    choose(broken)
    expect(await screen.findByText(/Something went wrong in this tool/)).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith(new Error('disk on fire'))
  })
})
