import { describe, expect, it } from 'vitest'
import { elapsedMs } from '#lib/time/timer.js'
import { RESET, addLap, lapRows, lapsText, pauseWatch, startWatch } from './tool.js'

describe('stopwatch', () => {
  it('runs, pauses and goes on', () => {
    const running = startWatch(RESET, 1000)
    expect(elapsedMs(running.timer, 3500)).toBe(2500)
    const paused = pauseWatch(running, 3500)
    expect(elapsedMs(paused.timer, 60_000)).toBe(2500)
    expect(elapsedMs(startWatch(paused, 60_000).timer, 61_000)).toBe(3500)
    expect(RESET).toEqual({ timer: { running: false, since: null, banked: 0 }, laps: [] })
  })

  it('marks laps only while it runs', () => {
    const running = startWatch(RESET, 1000)
    const one = addLap(running, 11_000)
    const two = addLap(one, 16_500)
    expect(two.laps).toEqual([10_000, 15_500])
    const paused = pauseWatch(two, 20_000)
    expect(addLap(paused, 30_000)).toBe(paused)
    expect(addLap(RESET, 5000)).toBe(RESET)
  })

  it('shows each lap with its own time and the total', () => {
    expect(lapRows([])).toEqual([])
    expect(lapRows([10_000])).toEqual([{ number: 1, lap: '00:10.00', total: '00:10.00', note: '' }])
    expect(lapRows([10_000, 15_500, 3_675_250, 3_685_250])).toEqual([
      { number: 1, lap: '00:10.00', total: '00:10.00', note: '' },
      { number: 2, lap: '00:05.50', total: '00:15.50', note: 'fastest' },
      { number: 3, lap: '1:00:59.75', total: '1:01:15.25', note: 'slowest' },
      { number: 4, lap: '00:10.00', total: '1:01:25.25', note: '' },
    ])
    // Laps of the same length: none is the fastest.
    expect(lapRows([5000, 10_000]).map((row) => row.note)).toEqual(['', ''])
  })

  it('writes the laps for a spreadsheet', () => {
    expect(lapsText([])).toBe('')
    expect(lapsText([10_000, 15_500])).toBe(
      'Lap\tLap time\tTotal\n1\t00:10.00\t00:10.00\n2\t00:05.50\t00:15.50',
    )
  })
})
