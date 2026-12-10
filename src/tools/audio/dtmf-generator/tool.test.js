import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  GAP_FIELD,
  MOST_SECONDS,
  SEQUENCE_FIELD,
  START_VOLUME,
  TONE_FIELD,
  WAV_RATE,
  keyText,
  planText,
  readSequence,
  readTimes,
  sequenceWav,
} from './tool.js'

const TIMES = { tone: 150, gap: 100 }

describe('DTMF generator', () => {
  it('reads the two lengths', () => {
    expect(readTimes({ tone: '150', gap: '100' })).toEqual({ times: TIMES, errors: {} })
    expect(readTimes({ tone: ' 2,000 ', gap: '40' })).toEqual({
      times: { tone: 2000, gap: 40 },
      errors: {},
    })
    expect(TONE_FIELD.default).toBe(150)
    expect(GAP_FIELD.default).toBe(100)
    expect(START_VOLUME).toBe(50)
  })

  it('says which length cannot be read, and why', () => {
    expect(readTimes({ tone: '10', gap: '100' })).toEqual({
      errors: { tone: 'Enter a number from 40 to 2000.' },
    })
    expect(readTimes({ tone: '', gap: 'short' })).toEqual({
      errors: { tone: 'Enter a number.', gap: 'Enter a number.' },
    })
    expect(readTimes({ tone: '150.5', gap: '5000' })).toEqual({
      errors: { tone: 'Enter a whole number.', gap: 'Enter a number from 40 to 2000.' },
    })
  })

  it('names the two frequencies of a key', () => {
    expect(keyText('5')).toBe('5: 770 Hz + 1336 Hz')
    expect(keyText('#')).toBe('#: 941 Hz + 1477 Hz')
    expect(keyText('A')).toBe('A: 697 Hz + 1633 Hz')
  })

  it('reads a sequence as a plan', () => {
    const { keys, plan } = readSequence('555-0123', TIMES)
    expect(keys).toEqual([...'5550123'])
    expect(plan.tones).toHaveLength(7)
    expect(plan.seconds).toBeCloseTo(1.65)
    expect(planText(plan)).toBe('7 tones in 1.65 seconds')
    expect(planText(readSequence('1', { tone: 1000, gap: 100 }).plan)).toBe('1 tone in 1 second')
    expect(planText(readSequence('1,2', TIMES).plan)).toBe('2 tones in 1.4 seconds')
  })

  it('refuses what is no key', () => {
    expect(() => readSequence('12Z', TIMES)).toThrow(ToolError)
    expect(() => readSequence('', TIMES)).toThrow('Type the keys to play')
    expect(SEQUENCE_FIELD.description).toContain('a comma for a pause of one second')
  })

  it('refuses a sequence that would play for too long', () => {
    const long = { tone: 2000, gap: 2000 }
    expect(readSequence('1'.repeat(30), long).plan.seconds).toBeCloseTo(118)
    expect(() => readSequence('1'.repeat(31), long)).toThrow(
      'That would play for 122 seconds. This page plays 120 at most',
    )
    expect(() => readSequence(`1${','.repeat(121)}`, TIMES)).toThrow(ToolError)
    expect(MOST_SECONDS).toBe(120)
  })

  it('writes a sequence as a sound file of its length', () => {
    const { bytes, name } = sequenceWav(readSequence('555-0123', TIMES))
    expect(name).toBe('dtmf-5550123.wav')
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RIFF')
    expect(bytes).toHaveLength(44 + Math.ceil(1.65 * WAV_RATE) * 2)
    expect(new DataView(bytes.buffer).getUint32(24, true)).toBe(44100)
    // The file is not silent.
    const view = new DataView(bytes.buffer, 44)
    let loudest = 0
    for (let i = 0; i < 2000; i++) loudest = Math.max(loudest, Math.abs(view.getInt16(i * 2, true)))
    expect(loudest).toBeGreaterThan(20000)
  })

  it('names the file by its keys, as far as a file name takes them', () => {
    expect(sequenceWav(readSequence('*69#', TIMES)).name).toBe('dtmf-69.wav')
    expect(sequenceWav(readSequence('a,b', TIMES)).name).toBe('dtmf-AB.wav')
    expect(sequenceWav(readSequence('*#', TIMES)).name).toBe('dtmf.wav')
    expect(sequenceWav(readSequence('1234567890'.repeat(5), TIMES)).name).toBe(
      `dtmf-${'1234567890'.repeat(3)}.wav`,
    )
  })
})
