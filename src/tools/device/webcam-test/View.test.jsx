import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeMedia } from '../../../../tests/fake-media.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import { downloadBlob } from '#toolkit/download.js'
import WebcamTest from './View.jsx'

vi.mock('#toolkit/download.js', () => ({ downloadBlob: vi.fn() }))

const shown = (id) => document.querySelector(`[data-output="${id}"]`).textContent
const video = () => document.querySelector('video')
const button = (name) => screen.getByRole('button', { name })

async function started() {
  renderWithTheme(<WebcamTest />)
  await act(async () => fireEvent.click(button('Start the camera')))
}

/** The first picture arrives: the video knows its size. */
function arrive(width, height) {
  Object.defineProperty(video(), 'videoWidth', { value: width, configurable: true })
  Object.defineProperty(video(), 'videoHeight', { value: height, configurable: true })
  fireEvent(video(), new Event('loadedmetadata'))
}

let media
beforeEach(() => {
  media = fakeMedia()
})
afterEach(() => {
  media.remove()
  delete HTMLVideoElement.prototype.requestVideoFrameCallback
  delete HTMLVideoElement.prototype.cancelVideoFrameCallback
  vi.restoreAllMocks()
  vi.mocked(downloadBlob).mockClear()
})

describe('WebcamTest', () => {
  it('leaves the camera alone until it is asked', () => {
    renderWithTheme(<WebcamTest />)
    expect(media.asked).toEqual([])
    expect(video()).toBeNull()
    expect(screen.getByText(/nothing is recorded, saved or sent anywhere/)).toBeInTheDocument()
  })

  it('shows the picture and what the camera says about itself', async () => {
    await started()
    expect(video().srcObject).toBe(media.streams[0])
    expect(video()).toHaveAttribute('aria-label', 'Live picture from your camera')
    expect(video().muted).toBe(true)
    expect(shown('size')).toBe('1280 × 720 pixels, HD (720p)')
    expect(shown('rate')).toBe('30 frames per second')
    expect(shown('measured')).toBe('—')
    expect(shown('facing')).toBe('Front: it looks at you')
    expect(shown('camera')).toBe('Front camera')
    // One camera: nothing to choose from.
    expect(screen.queryByLabelText('Camera')).toBeNull()
  })

  it('takes the size of the picture that really arrives', async () => {
    await started()
    expect(button('Save a photo')).toBeDisabled()
    arrive(1920, 1080)
    expect(shown('size')).toBe('1920 × 1080 pixels, Full HD (1080p)')
    expect(button('Save a photo')).toBeEnabled()
    // A phone is turned upright.
    Object.defineProperty(video(), 'videoWidth', { value: 1080, configurable: true })
    Object.defineProperty(video(), 'videoHeight', { value: 1920, configurable: true })
    fireEvent(video(), new Event('resize'))
    expect(shown('ratio')).toBe('9:16')
  })

  it('counts the pictures where the browser tells of each', async () => {
    const waiting = []
    HTMLVideoElement.prototype.requestVideoFrameCallback = (callback) => waiting.push(callback)
    const cancel = vi.fn()
    HTMLVideoElement.prototype.cancelVideoFrameCallback = cancel
    await started()
    // A picture every 50 ms.
    for (let now = 0; now <= 1000; now += 50) act(() => waiting.at(-1)(now))
    expect(shown('measured')).toBe('20 frames per second')
    fireEvent.click(button('Stop the camera'))
    expect(cancel).toHaveBeenCalledWith(waiting.length)
  })

  it('saves a photo of what the page shows', async () => {
    const context = { translate: vi.fn(), scale: vi.fn(), drawImage: vi.fn() }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
    const blob = new Blob(['png'])
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(blob))
    await started()
    arrive(640, 480)

    expect(video()).toHaveAttribute('data-mirrored')
    fireEvent.click(button('Save a photo'))
    expect(context.translate).toHaveBeenCalledWith(640, 0)
    expect(context.scale).toHaveBeenCalledWith(-1, 1)
    expect(context.drawImage).toHaveBeenCalledWith(video(), 0, 0)
    expect(downloadBlob).toHaveBeenCalledWith(blob, 'webcam-photo.png')

    fireEvent.click(screen.getByLabelText('Mirror the picture'))
    expect(video()).not.toHaveAttribute('data-mirrored')
    fireEvent.click(button('Save a photo'))
    expect(context.translate).toHaveBeenCalledOnce()
    expect(downloadBlob).toHaveBeenCalledTimes(2)
  })

  it('switches the camera off', async () => {
    await started()
    const element = video()
    fireEvent.click(button('Stop the camera'))
    expect(media.streams[0].track.stopped).toBe(true)
    expect(element.srcObject).toBeNull()
    expect(video()).toBeNull()
    expect(button('Start the camera')).toBeInTheDocument()
  })

  it('lets one of several cameras be chosen', async () => {
    media = fakeMedia({
      cameras: [
        { deviceId: 'front', label: 'Front camera', settings: { width: 1280, height: 720 } },
        { deviceId: 'back', label: 'Back camera', settings: { width: 3840, height: 2160 } },
      ],
    })
    await started()
    expect(screen.getByLabelText('Camera')).toHaveValue('front')
    await act(async () =>
      fireEvent.change(screen.getByLabelText('Camera'), { target: { value: 'back' } }),
    )
    expect(media.asked[1].video.deviceId).toEqual({ exact: 'back' })
    expect(media.streams[0].track.stopped).toBe(true)
    expect(screen.getByLabelText('Camera')).toHaveValue('back')
    expect(shown('size')).toBe('3840 × 2160 pixels, 4K UHD (2160p)')
    expect(shown('camera')).toBe('Back camera')
  })

  it('says why there is no picture', async () => {
    media = fakeMedia({ refuse: 'NotAllowedError' })
    await started()
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(
      /^The camera was not allowed\./,
    )
    expect(video()).toBeNull()
  })

  it('says so when the camera is unplugged', async () => {
    await started()
    act(() => media.streams[0].track.end())
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(/^The camera stopped:/)
    expect(video()).toBeNull()
  })
})
