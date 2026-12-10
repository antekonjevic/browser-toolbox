import { describe, expect, it } from 'vitest'
import { dataText, waitText } from './amounts.js'

describe('waitText', () => {
  it('writes waits below a second in milliseconds', () => {
    expect(waitText(0.6)).toBe('600 ms')
    expect(waitText(0.0001)).toBe('0.1 ms')
    expect(waitText(0)).toBe('0 ms')
    expect(waitText(0.9999)).toBe('999.9 ms')
  })

  it('spells out longer waits', () => {
    expect(waitText(1)).toBe('1 second')
    expect(waitText(2.5)).toBe('2.5 seconds')
    expect(waitText(100)).toBe('1 minute 40 seconds')
    expect(waitText(86_400)).toBe('1 day')
  })
})

describe('dataText', () => {
  it('picks the unit that fits', () => {
    expect(dataText(0)).toBe('0 MB')
    expect(dataText(512.34)).toBe('512.3 MB')
    expect(dataText(1000)).toBe('1 GB')
    expect(dataText(181_440_000)).toBe('181.4 TB')
    expect(dataText(2_500_000_000)).toBe('2.5 PB')
  })

  it('stays in petabytes above them', () => {
    expect(dataText(4e12)).toBe('4,000 PB')
  })
})
