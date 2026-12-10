import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { wavBytes } from './wav.js'

describe('wavBytes', () => {
  it('writes the header every player expects', () => {
    const bytes = wavBytes(new Float32Array(4), 44100)
    expect(bytes).toHaveLength(52)
    expect(Buffer.from(bytes.subarray(0, 44)).toString('hex')).toBe(
      [
        '52494646', // RIFF
        '2c000000', // 44 bytes follow
        '57415645', // WAVE
        '666d7420', // fmt
        '10000000',
        '0100',
        '0100',
        '44ac0000', // 44,100 samples a second
        '88580100', // 88,200 bytes a second
        '0200',
        '1000',
        '64617461', // data
        '08000000',
      ].join(''),
    )
  })

  it('writes each sample as 16 bits, low byte first', () => {
    const bytes = wavBytes(Float32Array.of(0, 1, -1, 0.5, -0.25), 8000)
    const view = new DataView(bytes.buffer, 44)
    expect([0, 2, 4, 6, 8].map((at) => view.getInt16(at, true))).toEqual([
      0, 32767, -32767, 16384, -8192,
    ])
    expect(new DataView(bytes.buffer).getUint32(24, true)).toBe(8000)
    expect(new DataView(bytes.buffer).getUint32(40, true)).toBe(10)
  })

  it('cuts off what is over full scale', () => {
    const view = new DataView(wavBytes(Float32Array.of(1.5, -3), 8000).buffer, 44)
    expect([view.getInt16(0, true), view.getInt16(2, true)]).toEqual([32767, -32767])
  })

  it('writes an empty file for no samples', () => {
    expect(wavBytes(new Float32Array(0), 8000)).toHaveLength(44)
  })
})
