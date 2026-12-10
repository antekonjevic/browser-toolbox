import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import { pixels, WEB_ADDRESS, WIFI } from './qr-fixture.js'
import { QR_APP_URL } from '#site/config.js'
import QrCodeReader from './View.jsx'

/**
 * Stands in for what jsdom leaves out: decoding an image and drawing it on a
 * canvas. Every "file" decodes to the picture given here.
 */
function mockPicture(picture, { decodes = true } = {}) {
  const calls = []
  const bitmap = { width: picture.width, height: picture.height, close: vi.fn() }
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(async () => {
      if (!decodes) throw new DOMException('The source image could not be decoded.')
      return bitmap
    }),
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () {
    return {
      fillRect: (...box) => calls.push(['fill', ...box]),
      drawImage: (image, ...box) => calls.push(['draw', ...box]),
      getImageData: () => picture,
    }
  })
  return { calls, bitmap }
}

const choose = (name = 'code.png') =>
  fireEvent.change(document.querySelector('input[type="file"]'), {
    target: { files: [new File(['x'], name, { type: 'image/png' })] },
  })
const output = () => screen.findByRole('textbox', { name: 'Content of the QR code' })

describe('QrCodeReader', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('points to the QR code generator, which is another site', () => {
    renderWithTheme(<QrCodeReader />)
    expect(screen.getByRole('link', { name: 'QR code generator' })).toHaveAttribute(
      'href',
      QR_APP_URL,
    )
  })

  it('reads the code in a chosen picture', async () => {
    const { calls, bitmap } = mockPicture(pixels(WEB_ADDRESS, { scale: 20 }))
    renderWithTheme(<QrCodeReader />)
    expect(screen.queryByRole('textbox')).toBeNull()
    choose()
    expect(await output()).toHaveValue('https://example.com/')
    expect(document.querySelector('[data-output="info"]')).toHaveTextContent(
      'Web addressCheck the address before you open it',
    )
    // Drawn on white, at its own size, and the decoded picture is let go of.
    expect(calls).toEqual([
      ['fill', 0, 0, 660, 660],
      ['draw', 0, 0, 660, 660],
    ])
    expect(bitmap.close).toHaveBeenCalledOnce()
  })

  it('reads a pasted picture, and lists the parts of a Wi-Fi code', async () => {
    mockPicture(pixels(WIFI))
    renderWithTheme(<QrCodeReader />)
    const file = new File(['x'], 'image.png', { type: 'image/png' })
    fireEvent.paste(document, { clipboardData: { files: [file] } })
    expect(await output()).toHaveValue('WIFI:T:WPA;S:Cafe Guest;P:latte;;')
    const details = document.querySelector('[data-output="details"]')
    expect(within(details).getByText('Network name').nextSibling).toHaveTextContent('Cafe Guest')
    expect(within(details).getByText('Password').nextSibling).toHaveTextContent('latte')
    expect(within(details).getAllByRole('term')).toHaveLength(4)
  })

  it('says when there is no code, and reads the next picture', async () => {
    const blank = { data: new Uint8ClampedArray(40000).fill(255), width: 100, height: 100 }
    mockPicture(blank)
    renderWithTheme(<QrCodeReader />)
    choose('holiday.jpg')
    expect(await screen.findByText(/No QR code was found in this image/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()

    vi.restoreAllMocks()
    mockPicture(pixels(WEB_ADDRESS))
    choose()
    expect(await output()).toHaveValue('https://example.com/')
    expect(screen.queryByText(/No QR code was found/)).toBeNull()
  })

  it('says when the file is not a picture', async () => {
    mockPicture(pixels(WEB_ADDRESS), { decodes: false })
    renderWithTheme(<QrCodeReader />)
    choose('notes.txt')
    expect(await screen.findByText(/This file could not be read as an image/)).toBeInTheDocument()
  })
})
