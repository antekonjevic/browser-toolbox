import { describe as group, expect, it } from 'vitest'
import { METER, describe, examples, frameSeen, outputs } from './tool.js'

group('describe', () => {
  it.each(examples)('example $#', ({ reading, output }) => {
    expect(describe(reading)).toEqual(output)
  })

  it('has a value for every output, and no other', () => {
    expect(Object.keys(describe(examples[0].reading))).toEqual(outputs.map(({ id }) => id))
  })
})

group('frameSeen', () => {
  it('starts to count with the first picture', () => {
    expect(frameSeen(METER, 500)).toEqual({ since: 500, frames: 0, rate: null })
  })

  it('counts for a second, then says the rate and starts again', () => {
    let meter = METER
    // A picture every 40 ms: 25 in a second.
    for (let now = 0; now < 1000; now += 40) meter = frameSeen(meter, now)
    expect(meter).toEqual({ since: 0, frames: 24, rate: null })
    meter = frameSeen(meter, 1000)
    expect(meter).toEqual({ since: 1000, frames: 0, rate: 25 })
    // The rate stays until the next second is full.
    meter = frameSeen(meter, 1040)
    expect(meter).toEqual({ since: 1000, frames: 1, rate: 25 })
  })

  it('takes the time that really passed', () => {
    let meter = frameSeen(METER, 0)
    meter = frameSeen(meter, 700)
    meter = frameSeen(meter, 1400)
    expect(meter.rate).toBeCloseTo(2000 / 1400)
  })
})
