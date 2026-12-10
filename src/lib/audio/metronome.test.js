import { describe, expect, it } from 'vitest'
import {
  MOST_BEATS,
  TEMPO_LEAST,
  TEMPO_MOST,
  TEMPO_START,
  addTap,
  beatAt,
  clampTempo,
  clickSamples,
  dueBeats,
  tapTempo,
  tempoName,
} from './metronome.js'

describe('tempoName', () => {
  it('names a tempo as musicians do', () => {
    expect(tempoName(20)).toBe('Grave')
    expect(tempoName(39)).toBe('Grave')
    expect(tempoName(40)).toBe('Largo')
    expect(tempoName(60)).toBe('Larghetto')
    expect(tempoName(70)).toBe('Adagio')
    expect(tempoName(90)).toBe('Andante')
    expect(tempoName(108)).toBe('Moderato')
    expect(tempoName(120)).toBe('Allegro')
    expect(tempoName(160)).toBe('Vivace')
    expect(tempoName(180)).toBe('Presto')
    expect(tempoName(200)).toBe('Prestissimo')
    expect(tempoName(300)).toBe('Prestissimo')
  })
})

describe('clampTempo', () => {
  it('keeps a tempo whole and within the limits', () => {
    expect(clampTempo(119.6)).toBe(120)
    expect(clampTempo(3)).toBe(TEMPO_LEAST)
    expect(clampTempo(999)).toBe(TEMPO_MOST)
    expect(clampTempo(TEMPO_START)).toBe(120)
    expect(MOST_BEATS).toBe(12)
  })
})

describe('tapping a tempo', () => {
  it('needs two taps', () => {
    expect(tapTempo([])).toBeNull()
    expect(tapTempo(addTap([], 1000))).toBeNull()
    expect(tapTempo(addTap([1000], 1500))).toBe(120)
  })

  it('takes the mean of the taps', () => {
    const taps = [0, 480, 1010, 1500, 2000].reduce(addTap, [])
    expect(taps).toHaveLength(5)
    expect(tapTempo(taps)).toBe(120)
    expect(tapTempo([0, 1000, 2000])).toBe(60)
    expect(tapTempo([0, 333, 667, 1000])).toBe(180)
  })

  it('follows the last eight taps', () => {
    let taps = []
    for (let i = 0; i < 6; i++) taps = addTap(taps, i * 1000)
    for (let i = 1; i <= 8; i++) taps = addTap(taps, 5000 + i * 500)
    expect(taps).toHaveLength(8)
    expect(tapTempo(taps)).toBe(120)
  })

  it('starts again after a silence', () => {
    const taps = addTap(addTap([], 0), 500)
    expect(addTap(taps, 2500)).toEqual([0, 500, 2500])
    expect(addTap(taps, 2501)).toEqual([2501])
  })

  it('stays within the tempos the metronome plays', () => {
    expect(tapTempo([0, 50])).toBe(TEMPO_MOST)
    expect(tapTempo([0, 2000])).toBe(30)
  })
})

describe('dueBeats', () => {
  it('lists the beats before a time and says which comes next', () => {
    const { due, next } = dueBeats({ time: 10, beat: 0 }, 11.2, 120, 4)
    expect(due).toEqual([
      { time: 10, beat: 0 },
      { time: 10.5, beat: 1 },
      { time: 11, beat: 2 },
    ])
    expect(next).toEqual({ time: 11.5, beat: 3 })
  })

  it('starts the bar again after its last beat', () => {
    const { due, next } = dueBeats({ time: 0, beat: 2 }, 2.5, 60, 3)
    expect(due.map(({ beat }) => beat)).toEqual([2, 0, 1])
    expect(next).toEqual({ time: 3, beat: 2 })
  })

  it('has nothing to send while the next beat is still ahead', () => {
    const next = { time: 5, beat: 1 }
    expect(dueBeats(next, 5, 100, 4)).toEqual({ due: [], next })
  })

  it('takes a new tempo from the next beat on', () => {
    const first = dueBeats({ time: 0, beat: 0 }, 0.9, 120, 4)
    expect(first.next.time).toBe(1)
    expect(dueBeats(first.next, 2.9, 60, 4).due.map(({ time }) => time)).toEqual([1, 2])
  })

  it('fits the count to a bar that became shorter', () => {
    expect(dueBeats({ time: 0, beat: 5 }, 0.1, 60, 4).due).toEqual([{ time: 0, beat: 1 }])
    expect(dueBeats({ time: 0, beat: 3 }, 0.1, 60, 1)).toEqual({
      due: [{ time: 0, beat: 0 }],
      next: { time: 1, beat: 0 },
    })
  })
})

describe('beatAt', () => {
  const sent = [
    { time: 1, beat: 0 },
    { time: 1.5, beat: 1 },
    { time: 2, beat: 2 },
  ]

  it('finds the beat that is sounding', () => {
    expect(beatAt(sent, 0.9)).toBeNull()
    expect(beatAt(sent, 1)).toEqual({ time: 1, beat: 0 })
    expect(beatAt(sent, 1.9)).toEqual({ time: 1.5, beat: 1 })
    expect(beatAt(sent, 60)).toEqual({ time: 2, beat: 2 })
    expect(beatAt([], 1)).toBeNull()
  })
})

describe('clickSamples', () => {
  /** How often the samples change sign: twice for every wave. */
  const crossings = (samples) =>
    samples.reduce((count, s, i) => count + (i > 0 && s >= 0 !== samples[i - 1] >= 0 ? 1 : 0), 0)

  it('is a twentieth of a second of a tone that dies away', () => {
    const click = clickSamples(48000, false)
    expect(click).toHaveLength(2400)
    expect(click[0]).toBe(0)
    const loud = (from, to) => Math.max(...click.subarray(from, to).map(Math.abs))
    expect(loud(0, 100)).toBeGreaterThan(0.7)
    expect(loud(0, 2400)).toBeLessThanOrEqual(0.9)
    expect(loud(2300, 2400)).toBeLessThan(0.003)
  })

  it('is higher on the first beat of a bar', () => {
    // 1,000 and 1,500 hertz for 0.05 seconds: 50 and 75 waves.
    expect(crossings(clickSamples(48000, false))).toBeCloseTo(100, -1)
    expect(crossings(clickSamples(48000, true))).toBeCloseTo(150, -1)
  })
})
