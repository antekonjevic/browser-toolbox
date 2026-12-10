import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '../../../../tests/fake-audio.js'
import { fakeListening, fakeMedia, fakeRecorder } from '../../../../tests/fake-media.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import MicrophoneTest from './View.jsx'

const shown = (id) => document.querySelector(`[data-output="${id}"]`).textContent
const button = (name) => screen.getByRole('button', { name })
const bar = () => screen.queryByRole('meter')
const audio = () => document.querySelector('audio')
const tick = (ms = 50) => act(() => vi.advanceTimersByTime(ms))
const tone = (height) => Float32Array.from({ length: 2048 }, (_, i) => (i % 2 ? height : -height))

let media
let sound
let made
let recorders
let view

function setUp(options, { state } = {}) {
  media = fakeMedia(options)
  const system = fakeAudio({ state })
  const listening = fakeListening(system.Context)
  ;({ sound } = listening)
  ;({ made } = system)
  vi.stubGlobal('AudioContext', listening.Context)
  const recording = fakeRecorder()
  recorders = recording.made
  vi.stubGlobal('MediaRecorder', recording.Recorder)
}

async function started() {
  view = renderWithTheme(<MicrophoneTest />)
  await act(async () => fireEvent.click(button('Start the microphone')))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] })
  let clips = 0
  URL.createObjectURL = vi.fn(() => `blob:clip-${++clips}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  media.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  delete URL.createObjectURL
  delete URL.revokeObjectURL
})

describe('MicrophoneTest', () => {
  it('leaves the microphone alone until it is asked', () => {
    setUp()
    renderWithTheme(<MicrophoneTest />)
    expect(media.asked).toEqual([])
    expect(made).toHaveLength(0)
    expect(bar()).toBeNull()
    expect(screen.getByText(/Nothing is sent anywhere/)).toBeInTheDocument()
  })

  it('listens without playing the microphone back', async () => {
    setUp()
    await started()
    expect(media.asked).toEqual([{ audio: true }])
    const [context] = made
    const [source] = context.all('microphone')
    const [analyser] = context.all('analyser')
    expect(source.stream).toBe(media.streams[0])
    expect(source.to).toEqual([analyser])
    expect(analyser.to).toEqual([])
    expect(context.resumed).toBe(0)
    expect(shown('verdict')).toBe('Listening…')
    expect(shown('microphone')).toBe('Built-in microphone')
    expect(shown('sampleRate')).toBe('48,000 Hz')
    expect(shown('processing')).toBe(
      'Echo cancellation on, noise suppression on, automatic volume off',
    )
  })

  it('shows the level, and remembers the loudest moment', async () => {
    setUp()
    await started()
    expect(bar()).toHaveAttribute('aria-valuenow', '0')
    expect(bar()).toHaveAttribute('aria-valuetext', 'Silence')
    expect(bar()).toHaveAccessibleName('Level')

    sound.samples = tone(0.1)
    tick()
    expect(bar()).toHaveAttribute('aria-valuenow', '67')
    expect(bar()).toHaveAttribute('aria-valuetext', '\u{2212}20 dB')
    expect(bar().firstChild.style.width).toBe('67%')
    expect(shown('level')).toBe('\u{2212}20 dB')
    expect(shown('verdict')).toBe('The microphone works: it picks up sound.')

    sound.samples = tone(0.001)
    tick()
    expect(shown('level')).toBe('\u{2212}60 dB')
    expect(shown('loudest')).toBe('\u{2212}20 dB')
    expect(bar().lastChild.style.left).toBe('67%')
  })

  it('says so when only silence arrives', async () => {
    setUp()
    await started()
    tick(950)
    expect(shown('verdict')).toBe('Listening…')
    tick(50)
    expect(shown('verdict')).toMatch(/^Only pure silence arrives/)
  })

  it('wakes a sound system that starts asleep', async () => {
    setUp(undefined, { state: 'suspended' })
    await started()
    expect(made[0].resumed).toBe(1)
  })

  it('switches the microphone off, and starts from nothing the next time', async () => {
    setUp()
    await started()
    sound.samples = tone(0.5)
    tick()
    fireEvent.click(button('Stop the microphone'))
    expect(media.streams[0].track.stopped).toBe(true)
    expect(made[0].closed).toBe(true)
    expect(made[0].all('microphone')[0].to).toEqual([])
    expect(bar()).toBeNull()

    sound.samples = []
    await act(async () => fireEvent.click(button('Start the microphone')))
    expect(shown('loudest')).toBe('Silence')
    expect(shown('verdict')).toBe('Listening…')
  })

  it('records until it is stopped, and offers the recording', async () => {
    setUp()
    await started()
    expect(audio()).toBeNull()
    fireEvent.click(button('Record 5 seconds'))
    expect(recorders[0].stream).toBe(media.streams[0])
    expect(recorders[0].state).toBe('recording')
    fireEvent.click(button('Stop recording'))
    expect(recorders[0].state).toBe('inactive')
    expect(audio()).toHaveAttribute('src', 'blob:clip-1')
    expect(audio()).toHaveAccessibleName('Your recording')
    expect(URL.createObjectURL.mock.calls[0][0].type).toBe('audio/webm')
    expect(button('Record 5 seconds')).toBeInTheDocument()
    // The clock of the recording that was stopped by hand no longer runs.
    tick(5000)
    expect(URL.createObjectURL).toHaveBeenCalledOnce()
  })

  it('ends a recording after five seconds, and gives up the one before', async () => {
    setUp()
    await started()
    fireEvent.click(button('Record 5 seconds'))
    tick(4950)
    expect(button('Stop recording')).toBeInTheDocument()
    tick(50)
    expect(audio()).toHaveAttribute('src', 'blob:clip-1')

    fireEvent.click(button('Record 5 seconds'))
    tick(5000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:clip-1')
    expect(audio()).toHaveAttribute('src', 'blob:clip-2')
  })

  it('keeps what was recorded when the microphone is stopped, until the page is left', async () => {
    setUp()
    await started()
    fireEvent.click(button('Record 5 seconds'))
    fireEvent.click(button('Stop the microphone'))
    expect(recorders[0].state).toBe('inactive')
    expect(audio()).toHaveAttribute('src', 'blob:clip-1')
    expect(screen.queryByRole('button', { name: /ecord/ })).toBeNull()
    view.unmount()
    expect(URL.revokeObjectURL).toHaveBeenLastCalledWith('blob:clip-1')
  })

  it('offers no recording where the browser cannot record', async () => {
    setUp()
    vi.stubGlobal('MediaRecorder', undefined)
    await started()
    expect(bar()).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Record 5 seconds' })).toBeNull()
  })

  it('still names the microphone where the browser cannot measure sound', async () => {
    setUp()
    vi.stubGlobal('AudioContext', undefined)
    await started()
    tick(2000)
    expect(shown('microphone')).toBe('Built-in microphone')
    expect(shown('verdict')).toBe('Listening…')
  })

  it('lets one of several microphones be chosen', async () => {
    setUp({
      microphones: [
        { deviceId: 'a', label: 'Built-in', settings: { channelCount: 1 } },
        { deviceId: 'b', label: 'Headset', settings: { channelCount: 2 } },
      ],
    })
    await started()
    sound.samples = tone(0.5)
    tick()
    sound.samples = []
    expect(screen.getByLabelText('Microphone')).toHaveValue('a')
    await act(async () =>
      fireEvent.change(screen.getByLabelText('Microphone'), { target: { value: 'b' } }),
    )
    expect(media.asked[1]).toEqual({ audio: { deviceId: { exact: 'b' } } })
    expect(screen.getByLabelText('Microphone')).toHaveValue('b')
    expect(shown('microphone')).toBe('Headset')
    expect(shown('channels')).toBe('2 (stereo)')
    // The new microphone is judged on its own.
    expect(shown('loudest')).toBe('Silence')
    expect(made[0].closed).toBe(true)
  })

  it('says why it hears nothing', async () => {
    setUp({ refuse: 'NotFoundError' })
    await started()
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(
      /^No microphone was found\./,
    )
    expect(bar()).toBeNull()
  })
})
