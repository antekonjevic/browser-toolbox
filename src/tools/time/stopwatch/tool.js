// A stopwatch with laps.
import { STOPPED, elapsedMs, pauseTimer, startTimer, timerText } from '#lib/time/timer.js'

export const RESET = { timer: STOPPED, laps: [] }

export const startWatch = (watch, now) => ({ ...watch, timer: startTimer(watch.timer, now) })

export const pauseWatch = (watch, now) => ({ ...watch, timer: pauseTimer(watch.timer, now) })

/** Marks a lap: the total time at this moment. Only a running watch has laps. */
export const addLap = (watch, now) =>
  watch.timer.running ? { ...watch, laps: [...watch.laps, elapsedMs(watch.timer, now)] } : watch

const written = (ms) => timerText(ms, { hundredths: true })

/**
 * The laps as rows: each lap's own time and the total when it ended. With
 * two laps or more, the fastest and the slowest are named.
 */
export function lapRows(laps) {
  const times = laps.map((total, index) => total - (laps[index - 1] ?? 0))
  const [fastest, slowest] = [Math.min(...times), Math.max(...times)]
  return times.map((time, index) => ({
    number: index + 1,
    lap: written(time),
    total: written(laps[index]),
    note:
      times.length < 2 || fastest === slowest
        ? ''
        : time === fastest
          ? 'fastest'
          : time === slowest
            ? 'slowest'
            : '',
  }))
}

/** The laps as text with tabs, for pasting into a spreadsheet. */
export const lapsText = (laps) =>
  laps.length === 0
    ? ''
    : [
        'Lap\tLap time\tTotal',
        ...lapRows(laps).map((row) => `${row.number}\t${row.lap}\t${row.total}`),
      ].join('\n')
