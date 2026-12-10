// Lets a browser test hear what a page plays. The browser's sound system has
// no way to read back what reaches the speakers, so before the page loads,
// everything a page connects to the speakers is also connected to two
// analysers, one for each side.

function tap() {
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) {
      const context = this.context
      // Sound for one speaker goes to both, as it does on the way out.
      const both = context.createGain()
      both.channelCount = 2
      both.channelCountMode = 'explicit'
      both.channelInterpretation = 'speakers'
      const split = context.createChannelSplitter(2)
      const ears = [0, 1].map((side) => {
        const ear = context.createAnalyser()
        ear.fftSize = 32768
        ear.smoothingTimeConstant = 0
        connect.call(split, ear, side)
        return ear
      })
      connect.call(this, both)
      connect.call(both, split)
      window.heard = { context, ears }
    }
    return connect.apply(this, [target, ...rest])
  }
  // When each recorded sound (a click, a row of key tones) was asked to start.
  window.starts = []
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (at, ...rest) {
    window.starts.push({ at: at ?? this.context.currentTime, seconds: this.buffer.duration })
    return start.apply(this, [at, ...rest])
  }
}

/** Loads the page again with the tap in place. Call it before anything plays. */
export async function listenIn(page) {
  await page.addInitScript(tap)
  await page.reload()
  await page.locator('[data-tool-area][data-ready]').waitFor()
}

/**
 * What sounded in about the last two thirds of a second, for each side:
 * `level` (root mean square; full scale is 1), `peaks` (the frequencies that
 * stand out, strongest first, as [{ hertz, decibels }]) and `bands` (the mean
 * level in decibels of each octave from 100 Hz up, for the slope of a noise).
 * Null before the page has connected anything to the speakers.
 */
export function heard(page) {
  return page.evaluate(() => {
    if (!window.heard) return null
    const { context, ears } = window.heard
    const read = (ear) => {
      const wave = new Float32Array(ear.fftSize)
      ear.getFloatTimeDomainData(wave)
      const level = Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length)
      const decibels = new Float32Array(ear.frequencyBinCount)
      ear.getFloatFrequencyData(decibels)
      const width = context.sampleRate / ear.fftSize
      const peaks = []
      for (let i = 2; i < decibels.length - 1; i++) {
        const [before, here, after] = [decibels[i - 1], decibels[i], decibels[i + 1]]
        if (here < -70 || here <= before || here < after) continue
        // The top of the curve through the three points lies between the bins.
        const shift = (before - after) / (2 * (before - 2 * here + after))
        peaks.push({ hertz: (i + shift) * width, decibels: here })
      }
      peaks.sort((a, b) => b.decibels - a.decibels)
      const bands = []
      for (let low = 100; low * 2 < context.sampleRate / 2; low *= 2) {
        let power = 0
        const from = Math.round(low / width)
        const to = Math.round((low * 2) / width)
        for (let i = from; i < to; i++) power += 10 ** (decibels[i] / 10)
        bands.push(10 * Math.log10(power / (to - from)))
      }
      return { level, peaks: peaks.slice(0, 12), bands }
    }
    return { left: read(ears[0]), right: read(ears[1]), time: context.currentTime }
  })
}

/**
 * Waits until exactly these frequencies stand out on a side: every peak within
 * `within` decibels of the strongest. A peak counts as one of the expected
 * frequencies when it is less than 3 Hz away.
 */
export async function expectTones(page, expect, hertz, { side = 'left', within = 20 } = {}) {
  await expect
    .poll(async () => {
      const peaks = (await heard(page))?.[side].peaks ?? []
      return peaks
        .filter(({ decibels }) => decibels > peaks[0].decibels - within)
        .map(
          (peak) => hertz.find((each) => Math.abs(each - peak.hertz) < 3) ?? Math.round(peak.hertz),
        )
        .sort((a, b) => a - b)
    })
    .toEqual([...hertz].sort((a, b) => a - b))
}

/** Waits until nothing sounds on a side (or on both, when none is named). */
export async function expectSilence(page, expect, side, timeout = 5000) {
  await expect
    .poll(
      async () => {
        const sound = await heard(page)
        return Math.max(...(side ? [side] : ['left', 'right']).map((each) => sound[each].level))
      },
      { timeout },
    )
    .toBeLessThan(0.0005)
}

/** How many decibels a noise loses with every octave, from 200 Hz to 6,400 Hz. */
export async function noiseSlope(page, side = 'left') {
  const { bands } = (await heard(page))[side]
  const levels = bands.slice(1, 6)
  const mean = levels.reduce((a, b) => a + b) / levels.length
  let up = 0
  let down = 0
  levels.forEach((level, i) => {
    up += (i - 2) * (level - mean)
    down += (i - 2) ** 2
  })
  return up / down
}

/** When each recorded sound was asked to start, in seconds on the sound system's clock. */
export const starts = (page) => page.evaluate(() => window.starts)
