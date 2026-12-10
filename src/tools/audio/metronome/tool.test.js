import { describe, expect, it } from 'vitest'
import {
  ACCENT_FIELD,
  AHEAD_HIDDEN,
  AHEAD_SHOWN,
  BEATS_FIELD,
  LEAD_IN,
  LOOK_EVERY,
  START_VOLUME,
  TEMPO_FIELD,
  describeTempo,
  outputs,
  readTempo,
} from './tool.js'

describe('metronome', () => {
  it('reads a tempo as people type it', () => {
    expect(readTempo('120')).toEqual({ tempo: 120 })
    expect(readTempo(' 92.5 ')).toEqual({ tempo: 92.5 })
    expect(readTempo('20')).toEqual({ tempo: 20 })
    expect(readTempo('300')).toEqual({ tempo: 300 })
  })

  it('says what is wrong with anything else', () => {
    expect(readTempo('')).toEqual({ error: 'Type a tempo in beats a minute, such as 120.' })
    expect(readTempo('fast')).toEqual({ error: 'Enter a number.' })
    expect(readTempo('19')).toEqual({ error: 'Enter a number from 20 to 300.' })
    expect(readTempo('301')).toEqual({ error: 'Enter a number from 20 to 300.' })
  })

  it('describes a tempo', () => {
    expect(describeTempo(120, 4)).toEqual({ name: 'Allegro', beat: '0.5 s', bar: '2 s' })
    expect(describeTempo(90, 3)).toEqual({ name: 'Andante', beat: '0.67 s', bar: '2 s' })
    expect(describeTempo(20, 12)).toEqual({ name: 'Grave', beat: '3 s', bar: '36 s' })
    expect(outputs.map(({ id }) => id)).toEqual(['name', 'beat', 'bar'])
  })

  it('offers bars of 1 to 12 beats, and says its limits in the field', () => {
    expect(BEATS_FIELD.data.map(({ value }) => value)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
    ])
    expect(TEMPO_FIELD.description).toBe('Beats a minute, from 20 to 300')
    expect(ACCENT_FIELD.default).toBe(true)
    expect(START_VOLUME).toBe(70)
  })

  it('hands beats over sooner than the page is woken, shown or in the background', () => {
    expect(AHEAD_SHOWN).toBeGreaterThan((LOOK_EVERY / 1000) * 4)
    expect(AHEAD_HIDDEN).toBeGreaterThan(2)
    expect(LEAD_IN).toBeLessThan(AHEAD_SHOWN)
  })
})
