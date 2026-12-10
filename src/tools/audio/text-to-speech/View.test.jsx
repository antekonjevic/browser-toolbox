import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import TextToSpeech from './View.jsx'

const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.queryByRole('button', { name })
const type = (value) =>
  fireEvent.change(screen.getByLabelText('Text to read aloud'), { target: { value } })
const error = () => document.querySelector('[data-tool-error]')
const marked = () => document.querySelector('[data-output="highlights"] mark')
const voice = (name, lang, more = {}) => ({
  name,
  lang,
  voiceURI: `uri:${name}`,
  localService: true,
  default: false,
  ...more,
})

const VOICES = [
  voice('Anna', 'de-DE'),
  voice('Samantha', 'en-US', { default: true }),
  voice('Daniel', 'en-GB'),
  voice('Google US English', 'en-US', { localService: false }),
]

/** A stand-in for the browser's voices that speaks when the test says so. */
function fakeSpeech(voices = VOICES) {
  const synth = new EventTarget()
  Object.assign(synth, {
    voices,
    said: [],
    log: [],
    getVoices: () => synth.voices,
    speak: (piece) => synth.said.push(piece),
    cancel: () => synth.log.push('cancel'),
    pause: () => synth.log.push('pause'),
    resume: () => synth.log.push('resume'),
  })
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(text) {
        this.text = text
      }
    },
  )
  return synth
}

describe('TextToSpeech', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('offers the voices of the device, by language, and not those of a server', () => {
    fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    const select = screen.getByLabelText('Voice')
    expect([...select.querySelectorAll('optgroup')].map((group) => group.label)).toEqual([
      'English (United Kingdom)',
      'English (United States)',
      'German (Germany)',
    ])
    expect([...select.options].map((option) => option.textContent)).toEqual([
      'Daniel',
      'Samantha',
      'Anna',
    ])
    // The device's own choice speaks the reader's language: it is where the page starts.
    expect(select).toHaveValue('uri:Samantha')
    expect(screen.getByText('3 voices speak on this device')).toBeInTheDocument()
  })

  it('reads a text piece by piece, and marks the piece that is being read', () => {
    const synth = fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    const text = `${'This is the first sentence of a long text. '.repeat(4)}${'And this is the second half of it. '.repeat(5)}`
    type(text)
    press('Read aloud')
    expect(synth.said).toHaveLength(1)
    expect(synth.said[0]).toMatchObject({ lang: 'en-US', rate: 1, pitch: 1, volume: 1 })
    expect(synth.said[0].voice.name).toBe('Samantha')
    expect(synth.said[0].text).toBe('This is the first sentence of a long text. '.repeat(4))
    expect(screen.getByText('Reading part 1 of 2')).toBeInTheDocument()
    expect(marked()).toHaveTextContent('This is the first sentence')
    expect(button('Read aloud')).toBeNull()
    act(() => synth.said[0].onend())
    expect(screen.getByText('Reading part 2 of 2')).toBeInTheDocument()
    expect(marked()).toHaveTextContent('And this is the second half')
    act(() => synth.said[1].onend())
    expect(button('Read aloud')).toBeInTheDocument()
    expect(marked()).toBeNull()
  })

  it('reads with the voice, speed, pitch and volume that are set, also when they change on the way', () => {
    const synth = fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    fireEvent.change(screen.getByLabelText('Voice'), { target: { value: 'uri:Anna' } })
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Speed' }), { key: 'End' })
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Pitch' }), { key: 'ArrowLeft' })
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Volume' }), { key: 'ArrowLeft' })
    expect(screen.getByRole('slider', { name: 'Speed' })).toHaveAttribute('aria-valuetext', '2×')
    expect(screen.getByRole('slider', { name: 'Pitch' })).toHaveAttribute(
      'aria-valuetext',
      'Lower (0.9)',
    )
    type(`${'Erster Satz hier. '.repeat(11)}${'Zweiter Satz hier. '.repeat(3)}`)
    press('Read aloud')
    expect(synth.said[0]).toMatchObject({ lang: 'de-DE', rate: 2, pitch: 0.9, volume: 0.99 })
    expect(synth.said[0].voice.name).toBe('Anna')
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Speed' }), { key: 'Home' })
    act(() => synth.said[0].onend())
    expect(synth.said[1]).toMatchObject({ rate: 0.5 })
  })

  it('pauses, goes on and stops', () => {
    const synth = fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    type('Hello there.')
    press('Read aloud')
    expect(screen.getByText('Reading')).toBeInTheDocument()
    press('Pause')
    expect(button('Go on')).toBeInTheDocument()
    press('Go on')
    expect(button('Pause')).toBeInTheDocument()
    press('Stop')
    expect(synth.log).toEqual(['cancel', 'resume', 'pause', 'resume', 'cancel'])
    expect(button('Read aloud')).toBeInTheDocument()
    // What the browser still reports about the piece that was cut off changes nothing.
    act(() => synth.said[0].onerror({ error: 'interrupted' }))
    expect(error()).toBeNull()
  })

  it('keeps reading the text it began with while the field is changed', () => {
    const synth = fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    type('Hello there.')
    press('Read aloud')
    type('Something else.')
    expect(marked()).toHaveTextContent('Hello there.')
    act(() => synth.said[0].onend())
    expect(synth.said).toHaveLength(1)
  })

  it('asks for a text when there is none', () => {
    const synth = fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    press('Read aloud')
    expect(error()).toHaveTextContent('Type or paste the text to read aloud.')
    expect(synth.said).toHaveLength(0)
    type('Now there is.')
    press('Read aloud')
    expect(error()).toBeNull()
  })

  it('says why when the voice fails', () => {
    const synth = fakeSpeech()
    renderWithTheme(<TextToSpeech />)
    type('Hello there.')
    press('Read aloud')
    act(() => synth.said[0].onerror({ error: 'synthesis-failed' }))
    expect(error()).toHaveTextContent(
      'The voice stopped (the browser calls it \u{201c}synthesis-failed\u{201d})',
    )
    expect(button('Read aloud')).toBeInTheDocument()
  })

  it('takes in voices that the browser lists only after the page', () => {
    const synth = fakeSpeech([])
    renderWithTheme(<TextToSpeech />)
    expect(screen.getByLabelText('Voice')).toBeDisabled()
    expect(screen.getByText('No voice was found on this device')).toBeInTheDocument()
    synth.voices = [voice('Karen', 'en-AU')]
    act(() => synth.dispatchEvent(new Event('voiceschanged')))
    expect(screen.getByLabelText('Voice')).toHaveValue('uri:Karen')
    expect(screen.getByText('1 voice speaks on this device')).toBeInTheDocument()
  })

  it('says so when the browser has only voices on a server, and sends them nothing', () => {
    const synth = fakeSpeech([voice('Google US English', 'en-US', { localService: false })])
    renderWithTheme(<TextToSpeech />)
    type('Hello there.')
    press('Read aloud')
    expect(error()).toHaveTextContent(
      'This browser offers no voice that speaks on the device itself.',
    )
    expect(synth.said).toHaveLength(0)
  })

  it('says so where the browser cannot read aloud at all', () => {
    renderWithTheme(<TextToSpeech />)
    expect(screen.getByLabelText('Voice')).toBeDisabled()
    type('Hello there.')
    press('Read aloud')
    expect(error()).toHaveTextContent('This browser cannot read text aloud.')
  })

  it('falls silent when the page is left', () => {
    const synth = fakeSpeech()
    const { unmount } = renderWithTheme(<TextToSpeech />)
    type('Hello there.')
    press('Read aloud')
    unmount()
    expect(synth.log.at(-1)).toBe('cancel')
  })
})
