import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadBlob } from '#toolkit/download.js'
import { fakeAudio } from '../../../../tests/fake-audio.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DtmfGenerator from './View.jsx'

vi.mock('#toolkit/download.js', () => ({ downloadBlob: vi.fn() }))

const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.queryByRole('button', { name })
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const said = () => document.querySelector('[data-output="said"]')
const error = () => document.querySelector('[data-tool-error]')

function setUp() {
  const audio = fakeAudio()
  vi.stubGlobal('AudioContext', audio.Context)
  const view = renderWithTheme(<DtmfGenerator />)
  const sources = () => audio.made[0].all('source')
  return { ...audio, ...view, sources }
}

/** How strongly one frequency sounds in the samples of a buffer. */
function strength(buffer, frequency) {
  const samples = buffer.getChannelData(0)
  const k = (2 * Math.PI * frequency) / buffer.sampleRate
  let re = 0
  let im = 0
  samples.forEach((sample, i) => {
    re += sample * Math.cos(k * i)
    im += sample * Math.sin(k * i)
  })
  return (2 * Math.hypot(re, im)) / samples.length
}

describe('DtmfGenerator', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.mocked(downloadBlob).mockClear()
  })

  it('shows the keypad with its sixteen keys', () => {
    const { made } = setUp()
    expect(made).toHaveLength(0)
    const pad = screen.getByRole('group', { name: 'Keypad' })
    expect([...pad.querySelectorAll('button')].map((key) => key.textContent)).toEqual([
      ...'123A456B789C*0#D',
    ])
    expect(pad).toHaveTextContent('1209 Hz')
    expect(pad).toHaveTextContent('941 Hz')
  })

  it('sounds a key when it is pressed, types it, and names its two tones', () => {
    const { sources } = setUp()
    press('Key 5')
    const [{ buffer, loop, started }] = sources()
    expect({ loop, started }).toEqual({ loop: false, started: 0 })
    // 150 milliseconds of 770 and 1336 Hz.
    expect(buffer.length).toBe(7200)
    expect(strength(buffer, 770)).toBeGreaterThan(0.4)
    expect(strength(buffer, 1336)).toBeGreaterThan(0.4)
    expect(strength(buffer, 697)).toBeLessThan(0.05)
    expect(said()).toHaveTextContent('5: 770 Hz + 1336 Hz')
    press('Key #')
    press('Key A')
    expect(screen.getByLabelText('Keys to play')).toHaveValue('5#A')
    expect(said()).toHaveTextContent('A: 697 Hz + 1633 Hz')
    expect(button('Play the keys')).toBeInTheDocument()
  })

  it('cuts off a key that still sounds when the next one is pressed', () => {
    const { sources } = setUp()
    press('Key 1')
    press('Key 2')
    expect(sources()[0].stopped).toBeCloseTo(0.03)
    expect(sources()[1].stopped).toBeNull()
  })

  it('plays a typed sequence with the lengths that are set, and can be stopped', () => {
    const { sources } = setUp()
    type('Keys to play', '555-0123')
    type('Tone length', '200')
    type('Gap between tones', '50')
    press('Play the keys')
    const [source] = sources()
    // Seven tones of 0.2 seconds with six gaps of 0.05.
    expect(source.buffer.duration).toBeCloseTo(1.7)
    expect(said()).toHaveTextContent('7 tones in 1.7 seconds')
    expect(button('Stop')).toHaveAttribute('data-playing', 'true')
    press('Stop')
    expect(source.stopped).toBeCloseTo(0.03)
    act(() => source.end())
    expect(button('Play the keys')).toBeInTheDocument()
  })

  it('is ready again when a sequence has played to its end', () => {
    const { sources } = setUp()
    type('Keys to play', '12')
    press('Play the keys')
    expect(button('Stop')).toBeInTheDocument()
    act(() => sources()[0].end())
    expect(button('Play the keys')).toBeInTheDocument()
  })

  it('keeps playing a sequence that replaced another when the first one ends', () => {
    const { sources } = setUp()
    type('Keys to play', '12')
    press('Play the keys')
    press('Key 3')
    expect(button('Play the keys')).toBeInTheDocument()
    type('Keys to play', '456')
    press('Play the keys')
    // The two sounds that were cut off end now; the third still plays.
    act(() => sources()[0].end())
    act(() => sources()[1].end())
    expect(button('Stop')).toBeInTheDocument()
  })

  it('says what is no key, and plays nothing', () => {
    const { made } = setUp()
    type('Keys to play', '555-FILM')
    press('Play the keys')
    expect(error()).toHaveTextContent('\u{201c}F\u{201d} is not a key')
    expect(made).toHaveLength(0)
    press('Play the keys')
    type('Keys to play', '555')
    press('Play the keys')
    expect(error()).toBeNull()
    expect(made[0].all('source')).toHaveLength(1)
  })

  it('says which length cannot be read, and waits for one that can', () => {
    const { made, sources } = setUp()
    type('Keys to play', '12')
    type('Tone length', '5')
    expect(screen.getByText('Enter a number from 40 to 2000.')).toBeInTheDocument()
    press('Play the keys')
    press('Save as a WAV file')
    expect(made).toHaveLength(0)
    expect(downloadBlob).not.toHaveBeenCalled()
    // A key still sounds, for the usual length.
    press('Key 9')
    expect(sources()[0].buffer.length).toBe(7200)
  })

  it('saves the sequence as a sound file', async () => {
    setUp()
    type('Keys to play', '*67 555-0123')
    press('Save as a WAV file')
    expect(downloadBlob).toHaveBeenCalledOnce()
    const [blob, name] = vi.mocked(downloadBlob).mock.calls[0]
    expect(name).toBe('dtmf-675550123.wav')
    expect(blob.type).toBe('audio/wav')
    // Ten tones of 0.15 seconds and nine gaps of 0.1, at 44,100 samples a second.
    expect(blob.size).toBe(44 + Math.ceil(2.4 * 44100) * 2)
    type('Keys to play', 'nothing')
    press('Save as a WAV file')
    expect(error()).toHaveTextContent('is not a key')
    expect(downloadBlob).toHaveBeenCalledOnce()
  })

  it('follows the volume slider', () => {
    const { made } = setUp()
    press('Key 1')
    expect(made[0].all('gain')[0].gain.value).toBeCloseTo(0.25)
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Volume' }), { key: 'Home' })
    expect(made[0].all('gain')[0].gain.calls.at(-1).slice(0, 2)).toEqual(['setTargetAtTime', 0])
  })

  it('says so where the browser has no sound for pages', () => {
    vi.stubGlobal('AudioContext', undefined)
    renderWithTheme(<DtmfGenerator />)
    press('Key 1')
    expect(error()).toHaveTextContent('This browser cannot play sound from a web page.')
    expect(said()).toBeEmptyDOMElement()
    type('Keys to play', '12')
    press('Play the keys')
    expect(button('Play the keys')).toBeInTheDocument()
  })

  it('lets go of the sound system when the page is left', () => {
    const { made, unmount } = setUp()
    press('Key 1')
    unmount()
    expect(made[0].closed).toBe(true)
  })
})
