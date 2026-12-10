import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '../../../../tests/fake-audio.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import ToneGenerator from './View.jsx'

const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const type = (value) => fireEvent.change(screen.getByLabelText('Frequency'), { target: { value } })
const choose = (name) => fireEvent.click(screen.getByRole('radio', { name }))
const output = (id) => document.querySelector(`[data-output="${id}"]`)
const slider = (name) => screen.getByRole('slider', { name })

/** Renders the page with a sound system that remembers what it was asked. */
function setUp() {
  const audio = fakeAudio()
  vi.stubGlobal('AudioContext', audio.Context)
  const view = renderWithTheme(<ToneGenerator />)
  return { ...audio, ...view }
}

describe('ToneGenerator', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('starts silent, at 440 Hz, and says which note that is', () => {
    const { made } = setUp()
    expect(made).toHaveLength(0)
    expect(screen.getByLabelText('Frequency')).toHaveValue('440')
    expect(output('note')).toHaveTextContent('A4')
    expect(output('wavelength')).toHaveTextContent('78 cm')
    expect(slider('Volume')).toHaveAttribute('aria-valuetext', '40%')
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('plays the tone that is set, and stops it', () => {
    const { made } = setUp()
    type('1000')
    choose('Square')
    choose('Left')
    press('Play')
    const [context] = made
    const [tone] = context.all('tone')
    expect(tone).toMatchObject({ type: 'square', started: 0, stopped: null })
    expect(tone.frequency.value).toBe(1000)
    expect(context.all('side')[0].pan.value).toBe(-1)
    // The volume of 40% is a sixth of full scale.
    expect(context.all('gain')[0].gain.value).toBeCloseTo(0.16)
    press('Stop')
    expect(tone.stopped).toBeCloseTo(0.03)
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('changes the tone while it plays', () => {
    const { made } = setUp()
    press('Play')
    const [tone] = made[0].all('tone')
    const calls = () => tone.frequency.calls.map(([, value]) => value)
    type('880')
    expect(calls().at(-1)).toBe(880)
    expect(output('note')).toHaveTextContent('A5')
    choose('Sawtooth')
    expect(tone.type).toBe('sawtooth')
    choose('Right')
    expect(made[0].all('side')[0].pan.calls.at(-1)).toEqual(['setTargetAtTime', 1, 0, 0.015])
    fireEvent.keyDown(slider('Volume'), { key: 'ArrowRight' })
    expect(made[0].all('gain')[0].gain.calls.at(-1)).toEqual([
      'setTargetAtTime',
      0.41 ** 2,
      0,
      0.015,
    ])
    // One tone all along: nothing was started a second time.
    expect(made[0].all('tone')).toHaveLength(1)
  })

  it('keeps the last tone while the field holds something that is no frequency', () => {
    const { made } = setUp()
    press('Play')
    const [tone] = made[0].all('tone')
    type('30000')
    expect(screen.getByText('Enter a number from 1 to 22000.')).toBeInTheDocument()
    expect(output('note')).toHaveTextContent('A4')
    type('')
    expect(screen.getByText('Type a frequency in hertz, such as 440.')).toBeInTheDocument()
    expect(tone.frequency.calls.every(([, value]) => value === 440)).toBe(true)
    type('220')
    expect(tone.frequency.calls.at(-1)[1]).toBe(220)
  })

  it('moves the frequency with the slider, a step of pitch at a time', () => {
    setUp()
    const pitch = slider('Frequency on a slider, 20 to 20,000 Hz')
    expect(pitch).toHaveAttribute('aria-valuetext', '440 Hz')
    fireEvent.keyDown(pitch, { key: 'ArrowRight' })
    expect(screen.getByLabelText('Frequency')).toHaveValue('443')
    fireEvent.keyDown(pitch, { key: 'End' })
    expect(screen.getByLabelText('Frequency')).toHaveValue('20000')
    expect(pitch).toHaveAttribute('aria-valuetext', '20,000 Hz')
    fireEvent.keyDown(pitch, { key: 'Home' })
    expect(screen.getByLabelText('Frequency')).toHaveValue('20')
  })

  it('lets go of the sound system when the page is left', () => {
    const { made, unmount } = setUp()
    press('Play')
    unmount()
    expect(made[0].closed).toBe(true)
  })

  it('says so where the browser has no sound for pages', () => {
    vi.stubGlobal('AudioContext', undefined)
    renderWithTheme(<ToneGenerator />)
    press('Play')
    expect(document.querySelector('[data-tool-error]')).toHaveTextContent(
      'This browser cannot play sound from a web page.',
    )
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })
})
