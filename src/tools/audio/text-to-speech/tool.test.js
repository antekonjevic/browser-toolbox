import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  MOST_TEXT,
  NO_SPEECH,
  NO_VOICE,
  PITCH,
  SPEED,
  START_VOLUME,
  TEXT_FIELD,
  markedText,
  pitchText,
  progressText,
  readText,
  speedText,
  voiceProblem,
} from './tool.js'

describe('text to speech', () => {
  it('cuts a text into pieces to read', () => {
    expect(readText('Hello there.')).toEqual([{ start: 0, end: 12 }])
    const long = 'This is a sentence of some length. '.repeat(20)
    const parts = readText(long)
    expect(parts.length).toBeGreaterThan(3)
    parts.forEach(({ start, end }) => expect(end - start).toBeLessThanOrEqual(200))
  })

  it('asks for a text when there is none', () => {
    expect(() => readText('')).toThrow(ToolError)
    expect(() => readText(' \n\t')).toThrow('Type or paste the text to read aloud.')
  })

  it('stops at a length no one listens to', () => {
    expect(readText('word '.repeat(MOST_TEXT / 5)).length).toBeGreaterThan(400)
    expect(() => readText('x'.repeat(MOST_TEXT + 1))).toThrow(
      'That is 100,001 characters. This page reads 100,000 at most.',
    )
  })

  it('puts the speed and the pitch in words', () => {
    expect(speedText(1)).toBe('Normal')
    expect(speedText(1.5)).toBe('1.5×')
    expect(speedText(0.5)).toBe('0.5×')
    expect(speedText(2)).toBe('2×')
    // A slider adds its steps up: 0.1 seven times is not quite 0.7.
    expect(speedText(0.7000000000000001)).toBe('0.7×')
    expect(pitchText(1)).toBe('Normal')
    expect(pitchText(0.6)).toBe('Lower (0.6)')
    expect(pitchText(1.4)).toBe('Higher (1.4)')
    expect(pitchText(0)).toBe('Lower (0)')
  })

  it('says how far the reading is', () => {
    expect(progressText(0, 1)).toBe('Reading')
    expect(progressText(0, 5)).toBe('Reading part 1 of 5')
    expect(progressText(4, 5)).toBe('Reading part 5 of 5')
  })

  it('marks the piece that is being read', () => {
    const text = 'One. Two. Three.'
    const parts = [
      { start: 0, end: 5 },
      { start: 5, end: 10 },
      { start: 10, end: 16 },
    ]
    expect(markedText(text, parts, 1)).toEqual([
      { text: 'One. ' },
      { text: 'Two. ', mark: 'Being read' },
      { text: 'Three.' },
    ])
    expect(markedText(text, parts, 0)).toEqual([
      { text: 'One. ', mark: 'Being read' },
      { text: 'Two. Three.' },
    ])
    expect(markedText(text, parts, 2)).toEqual([
      { text: 'One. Two. ' },
      { text: 'Three.', mark: 'Being read' },
    ])
  })

  it('explains why a voice stopped', () => {
    expect(voiceProblem('not-allowed')).toBe(
      'The browser did not let this page speak. Press Read aloud again.',
    )
    expect(voiceProblem('voice-unavailable')).toBe(
      'This voice is not there any more. Choose another one.',
    )
    expect(voiceProblem('language-unavailable')).toBe(
      'This voice is not there any more. Choose another one.',
    )
    expect(voiceProblem('synthesis-failed')).toBe(
      'The voice stopped (the browser calls it \u{201c}synthesis-failed\u{201d}). Try again, or choose another voice.',
    )
  })

  it('starts at the voice as it was made, at full volume', () => {
    expect([SPEED.start, PITCH.start, START_VOLUME]).toEqual([1, 1, 100])
    expect([SPEED.min, SPEED.max, PITCH.min, PITCH.max]).toEqual([0.5, 2, 0, 2])
    expect(TEXT_FIELD.type).toBe('textarea')
    expect(NO_SPEECH).toContain('cannot read text aloud')
    expect(NO_VOICE).toContain('no voice that speaks on the device')
  })
})
