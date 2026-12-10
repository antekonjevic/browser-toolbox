import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { fakeMedia } from '../../tests/fake-media.js'
import { useMediaStream } from './useMediaStream.js'

let media
afterEach(() => media?.remove())

const started = async (device, deviceId) => {
  const hook = renderHook(() => useMediaStream(device))
  await act(() => hook.result.current.start(deviceId))
  return hook
}

describe('useMediaStream', () => {
  it('asks for nothing until it is started', () => {
    media = fakeMedia()
    const { result } = renderHook(() => useMediaStream('camera'))
    expect(result.current).toMatchObject({ stream: null, error: null, busy: false, devices: [] })
    expect(media.asked).toEqual([])
  })

  it('switches the camera on, and lists the cameras', async () => {
    media = fakeMedia()
    const { result } = await started('camera')
    expect(media.asked).toEqual([{ video: { width: { ideal: 4096 }, height: { ideal: 2160 } } }])
    expect(result.current.stream).toBe(media.streams[0])
    expect(result.current.error).toBeNull()
    expect(result.current.devices).toEqual([{ value: 'cam-1', label: 'Front camera' }])
  })

  it('switches off on stop, and when the tool leaves the page', async () => {
    media = fakeMedia()
    const { result, unmount } = await started('microphone')
    act(() => result.current.stop())
    expect(media.streams[0].track.stopped).toBe(true)
    expect(result.current.stream).toBeNull()

    await act(() => result.current.start())
    expect(media.streams[1].track.stopped).toBe(false)
    unmount()
    expect(media.streams[1].track.stopped).toBe(true)
  })

  it('switches from one device to another', async () => {
    media = fakeMedia({
      microphones: [
        { deviceId: 'a', label: 'Built-in' },
        { deviceId: 'b', label: 'Headset' },
      ],
    })
    const { result } = await started('microphone')
    await act(() => result.current.start('b'))
    expect(media.asked[1]).toEqual({ audio: { deviceId: { exact: 'b' } } })
    expect(media.streams[0].track.stopped).toBe(true)
    expect(result.current.stream.track.label).toBe('Headset')
    expect(result.current.devices).toHaveLength(2)
  })

  it('is busy while the browser asks, and says why there is nothing', async () => {
    media = fakeMedia({ refuse: 'NotAllowedError', hold: true })
    const { result } = renderHook(() => useMediaStream('camera'))
    let done
    act(() => {
      done = result.current.start()
    })
    expect(result.current.busy).toBe(true)
    await act(async () => {
      media.answer()
      await done
    })
    expect(result.current.busy).toBe(false)
    expect(result.current.error.message).toMatch(/^The camera was not allowed\./)
  })

  it('says so where the browser has no camera for pages', async () => {
    const { result } = await started('camera')
    expect(result.current.error.message).toMatch(/^This browser gives this page no camera\./)
    Object.defineProperty(navigator, 'mediaDevices', { value: {}, configurable: true })
    await act(() => result.current.start())
    expect(result.current.error.message).toMatch(/^This browser gives this page no camera\./)
    delete navigator.mediaDevices
  })

  it('throws away the answer to a request that was given up', async () => {
    media = fakeMedia({ hold: true })
    const { result } = renderHook(() => useMediaStream('camera'))
    let first
    act(() => {
      first = result.current.start()
    })
    act(() => result.current.stop())
    await act(async () => {
      media.answer()
      await first
    })
    // The camera that came too late is switched off again.
    expect(media.streams[0].track.stopped).toBe(true)
    expect(result.current).toMatchObject({ stream: null, busy: false, error: null })
  })

  it('throws away a refusal that comes too late', async () => {
    media = fakeMedia({ refuse: 'NotFoundError', hold: true })
    const { result } = renderHook(() => useMediaStream('camera'))
    let first
    act(() => {
      first = result.current.start()
    })
    act(() => result.current.stop())
    await act(async () => {
      media.answer()
      await first
    })
    expect(result.current.error).toBeNull()
  })

  it('keeps an old list of devices away from a newer request', async () => {
    media = fakeMedia()
    let list
    media.mediaDevices.enumerateDevices = () => new Promise((resolve) => (list = resolve))
    const { result } = renderHook(() => useMediaStream('camera'))
    let first
    act(() => {
      first = result.current.start()
    })
    await act(async () => {})
    act(() => result.current.stop())
    await act(async () => {
      list([{ kind: 'videoinput', deviceId: 'x', label: 'Late' }])
      await first
    })
    expect(result.current.devices).toEqual([])
  })

  it('goes without a list where the browser has none, or fails to give it', async () => {
    media = fakeMedia()
    delete media.mediaDevices.enumerateDevices
    const { result } = await started('camera')
    expect(result.current.stream).not.toBeNull()
    expect(result.current.devices).toEqual([])

    media.mediaDevices.enumerateDevices = () => Promise.reject(new Error('no'))
    await act(() => result.current.start())
    expect(result.current.stream).not.toBeNull()
    expect(result.current.devices).toEqual([])
  })

  it('says so when the device goes away', async () => {
    media = fakeMedia()
    const { result } = await started('microphone')
    const [stream] = media.streams
    act(() => stream.track.end())
    expect(result.current.stream).toBeNull()
    expect(result.current.error.message).toMatch(/^The microphone stopped:/)

    // The end of a stream that is no longer in use changes nothing.
    await act(() => result.current.start())
    act(() => stream.track.end())
    expect(result.current.stream).toBe(media.streams[1])
    expect(result.current.error).toBeNull()
  })
})
