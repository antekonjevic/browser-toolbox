import { describe, expect, it } from 'vitest'
import { constraintsFor, deviceChoices, mediaGone, mediaProblem, stopStream } from './media.js'

describe('constraintsFor', () => {
  it('asks a camera for the largest picture', () => {
    expect(constraintsFor('camera')).toEqual({
      video: { width: { ideal: 4096 }, height: { ideal: 2160 } },
    })
    expect(constraintsFor('camera', 'abc').video.deviceId).toEqual({ exact: 'abc' })
  })

  it('asks for any microphone, or for one', () => {
    expect(constraintsFor('microphone')).toEqual({ audio: true })
    expect(constraintsFor('microphone', 'abc')).toEqual({ audio: { deviceId: { exact: 'abc' } } })
  })
})

describe('mediaProblem', () => {
  const said = (name, device = 'camera') => mediaProblem(name === null ? null : { name }, device)

  it('says what to do about each way of failing', () => {
    expect(said(null).message).toMatch(/^This browser gives this page no camera\./)
    for (const name of ['NotAllowedError', 'SecurityError', 'PermissionDeniedError']) {
      expect(said(name).message).toMatch(/^The camera was not allowed\./)
    }
    for (const name of ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError']) {
      expect(said(name).message).toMatch(/^No camera was found\./)
    }
    for (const name of ['NotReadableError', 'TrackStartError', 'AbortError']) {
      expect(said(name).message).toMatch(/^The camera is there, but it could not be started\./)
    }
    expect(said('TypeError').message).toBe('The camera could not be started (TypeError).')
    expect(said('').message).toBe('The camera could not be started (unknown error).')
  })

  it('names the microphone, and is an error the page can show', () => {
    const problem = said('NotAllowedError', 'microphone')
    expect(problem.message).toMatch(/^The microphone was not allowed\./)
    expect(problem.message).toMatch(/keep the microphone from the browser\.$/)
    expect(problem.name).toBe('ToolError')
    expect(mediaGone('microphone').message).toMatch(/^The microphone stopped:/)
    expect(mediaGone('camera').name).toBe('ToolError')
  })
})

describe('stopStream', () => {
  it('stops every track, and takes no stream for an answer', () => {
    const stopped = []
    const stream = { getTracks: () => [1, 2].map((id) => ({ stop: () => stopped.push(id) })) }
    stopStream(stream)
    expect(stopped).toEqual([1, 2])
    expect(() => stopStream(null)).not.toThrow()
  })
})

describe('deviceChoices', () => {
  const devices = [
    { kind: 'videoinput', deviceId: 'a', label: 'Front camera' },
    { kind: 'audioinput', deviceId: 'b', label: 'Headset' },
    { kind: 'videoinput', deviceId: 'c', label: '' },
    { kind: 'videoinput', deviceId: '', label: '' },
    { kind: 'audiooutput', deviceId: 'd', label: 'Speakers' },
  ]

  it('keeps the devices of one kind, and numbers the nameless', () => {
    expect(deviceChoices(devices, 'camera')).toEqual([
      { value: 'a', label: 'Front camera' },
      { value: 'c', label: 'Camera 2' },
    ])
    expect(deviceChoices(devices, 'microphone')).toEqual([{ value: 'b', label: 'Headset' }])
    expect(deviceChoices([], 'microphone')).toEqual([])
  })
})
