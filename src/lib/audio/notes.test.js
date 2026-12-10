import { describe, expect, it } from 'vitest'
import { nearestNote, noteText } from './notes.js'

describe('nearestNote', () => {
  it('names the notes of the piano', () => {
    expect(nearestNote(440)).toEqual({ name: 'A4', frequency: 440, cents: 0 })
    expect(nearestNote(261.63).name).toBe('C4')
    expect(nearestNote(27.5).name).toBe('A0')
    expect(nearestNote(4186.01).name).toBe('C8')
    expect(nearestNote(466.16).name).toBe('A#4')
    expect(nearestNote(493.88).name).toBe('B4')
    expect(nearestNote(523.25).name).toBe('C5')
  })

  it('gives the exact frequency of the note', () => {
    expect(nearestNote(262).frequency).toBeCloseTo(261.6256, 3)
    expect(nearestNote(1000).frequency).toBeCloseTo(987.7666, 3)
  })

  it('says how far off the note a frequency is', () => {
    expect(nearestNote(432)).toMatchObject({ name: 'A4', cents: -32 })
    expect(nearestNote(445)).toMatchObject({ name: 'A4', cents: 20 })
    expect(nearestNote(1000)).toMatchObject({ name: 'B5', cents: 21 })
    expect(Object.is(nearestNote(439.99).cents, 0)).toBe(true)
  })

  it('goes below the piano and above hearing', () => {
    expect(nearestNote(8.18).name).toBe('C-1')
    expect(nearestNote(1).name).toBe('C-4')
    expect(nearestNote(20000).name).toBe('D#10')
  })
})

describe('noteText', () => {
  it('writes the note, with the cents when it is off', () => {
    expect(noteText(440)).toBe('A4')
    expect(noteText(432)).toBe('A4 \u{2212} 32 cents')
    expect(noteText(445)).toBe('A4 + 20 cents')
    expect(noteText(440.3)).toBe('A4 + 1 cent')
  })
})
