// Sound through the speakers, for the tools that play something: one way out
// with a volume, and the three things that are played through it.

// A sound that starts or stops at once clicks: it comes and goes over this many seconds.
const FADE = 0.03
// A change of pitch, side or volume glides for about this long.
const GLIDE = 0.015

/**
 * The page's way to the speakers. Browsers allow sound only after a click, so
 * `open` is called from the click that starts something; it returns
 * { context, output }, where `output` is what players connect to, or null
 * where the browser has no sound for pages.
 */
export function createSound(Context = globalThis.AudioContext) {
  let context = null
  let master = null
  let gain = 1
  return {
    open() {
      if (!Context) return null
      if (!context) {
        // A phone switched to silent plays nothing from a page that has not said
        // that playing is what it is for.
        if (navigator.audioSession) navigator.audioSession.type = 'playback'
        context = new Context()
        master = context.createGain()
        master.gain.value = gain
        master.connect(context.destination)
      }
      if (context.state !== 'running') context.resume()
      return { context, output: master }
    },
    /** The volume of everything, from 0 to 1, now or once there is sound. */
    setVolume(next) {
      gain = next
      master?.gain.setTargetAtTime(next, context.currentTime, GLIDE)
    },
    close() {
      context?.close()
      context = null
      master = null
    },
  }
}

/**
 * A volume in percent as what the sound is multiplied by. Squared, because a
 * slider that halves the wave does not sound half as loud.
 */
export const volumeGain = (percent) => (percent / 100) ** 2

/** Samples as a sound that can be played: one list of samples for each speaker. */
export function toBuffer(context, channels, sampleRate = context.sampleRate) {
  const buffer = context.createBuffer(channels.length, channels[0].length, sampleRate)
  channels.forEach((samples, i) => buffer.copyToChannel(samples, i))
  return buffer
}

/**
 * Plays a buffer through `output`: at the time `at` on the clock of the sound
 * system (now, if left out), again and again with `loop`, coming up over
 * `fadeIn` seconds. `onEnd` is called when it has ended or was stopped.
 * Returns { stop(fade) }, which lets it die away over `fade` seconds.
 */
export function playBuffer({ context, output }, buffer, options = {}) {
  const { at = context.currentTime, loop = false, fadeIn = 0, onEnd } = options
  const source = context.createBufferSource()
  const level = context.createGain()
  source.buffer = buffer
  source.loop = loop
  if (fadeIn > 0) {
    level.gain.setValueAtTime(0, at)
    level.gain.linearRampToValueAtTime(1, at + fadeIn)
  }
  source.connect(level)
  level.connect(output)
  source.onended = () => {
    level.disconnect()
    onEnd?.()
  }
  source.start(at)
  return {
    stop(fade = FADE) {
      const now = context.currentTime
      level.gain.cancelScheduledValues(now)
      level.gain.setValueAtTime(level.gain.value, now)
      level.gain.linearRampToValueAtTime(0, now + fade)
      source.stop(now + fade)
    },
  }
}

/**
 * Starts a tone that sounds until it is stopped: `frequency` in hertz, `wave`
 * as the sound system names its shapes (sine, square, sawtooth, triangle) and
 * `pan` from -1 (left speaker only) to 1 (right only). Returns
 * { set({ frequency, wave, pan }), stop() }.
 */
export function startTone({ context, output }, { frequency, wave, pan }) {
  const tone = context.createOscillator()
  const level = context.createGain()
  const side = context.createStereoPanner()
  const now = context.currentTime
  tone.type = wave
  tone.frequency.value = frequency
  side.pan.value = pan
  level.gain.setValueAtTime(0, now)
  level.gain.linearRampToValueAtTime(1, now + FADE)
  tone.connect(level)
  level.connect(side)
  side.connect(output)
  tone.onended = () => side.disconnect()
  tone.start(now)
  return {
    set(next) {
      tone.type = next.wave
      tone.frequency.setTargetAtTime(next.frequency, context.currentTime, GLIDE)
      side.pan.setTargetAtTime(next.pan, context.currentTime, GLIDE)
    },
    stop() {
      const at = context.currentTime
      level.gain.cancelScheduledValues(at)
      level.gain.setValueAtTime(level.gain.value, at)
      level.gain.linearRampToValueAtTime(0, at + FADE)
      tone.stop(at + FADE)
    },
  }
}

/** What a page says when `open` gave it nothing. */
export const NO_SOUND = 'This browser cannot play sound from a web page.'
