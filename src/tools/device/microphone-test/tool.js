// What a microphone test has heard so far, and what that says about the microphone.
import { decibelText, loudness, meterPercent, peakOf } from '#lib/audio/level.js'

// Louder than the noise of a quiet room: a voice, a clap, a tap on the microphone.
const HEARD = 0.01
// The top of what can be measured: sound this high is cut off.
const CLIPPED = 0.99
// How many readings of pure silence it takes to call a microphone muted (a second's worth).
const PATIENCE = 20

export const START = { level: 0, loudest: 0, heard: false, clipped: false, readings: 0 }

/** The test after one more reading: a short stretch of samples from the microphone. */
export function listen(test, samples) {
  const level = loudness(samples)
  return {
    level,
    loudest: Math.max(test.loudest, level),
    heard: test.heard || level >= HEARD,
    clipped: test.clipped || peakOf(samples) >= CLIPPED,
    readings: test.readings + 1,
  }
}

/** The meter: how full the bar is, where its mark for the loudest moment sits, and its words. */
export const meter = (test) => ({
  now: meterPercent(test.level),
  loudest: meterPercent(test.loudest),
  text: decibelText(test.level),
})

export const outputs = [
  { id: 'level', label: 'Level now' },
  { id: 'loudest', label: 'Loudest so far' },
  { id: 'sampleRate', label: 'Sample rate' },
  { id: 'channels', label: 'Channels' },
  { id: 'verdict', label: 'So far', wide: true },
  { id: 'microphone', label: 'Microphone', wide: true },
  { id: 'processing', label: 'Sound processing by the browser', wide: true },
]

function verdict(test) {
  if (test.clipped) {
    return 'The microphone works, but it is too loud at times: the tops of the sound are cut off. Turn its input volume down, or move away a little.'
  }
  if (test.heard) return 'The microphone works: it picks up sound.'
  if (test.loudest > 0) {
    return 'Only faint noise so far. Say something: the bar should jump. If it does not, the wrong microphone may be chosen, or its input volume is turned far down.'
  }
  if (test.readings >= PATIENCE) {
    return 'Only pure silence arrives, without even the faint hiss of a live microphone. It is probably muted: by a switch on the microphone or headset, or in the sound settings of the system.'
  }
  return 'Listening…'
}

const PROCESSING = [
  ['echoCancellation', 'echo cancellation'],
  ['noiseSuppression', 'noise suppression'],
  ['autoGainControl', 'automatic volume'],
]

function processing(settings) {
  const parts = PROCESSING.filter(([key]) => settings[key] !== undefined).map(
    ([key, name]) => `${name} ${settings[key] ? 'on' : 'off'}`,
  )
  const text = parts.join(', ')
  return text ? text[0].toUpperCase() + text.slice(1) : undefined
}

const CHANNELS = { 1: '1 (mono)', 2: '2 (stereo)' }

/**
 * The values to show. `settings` is what the microphone says about itself
 * (not every browser tells everything) and `label` is its name.
 */
export function describe(test, settings, label) {
  const { channelCount, sampleRate } = settings
  return {
    level: decibelText(test.level),
    loudest: decibelText(test.loudest),
    sampleRate: sampleRate > 0 ? `${sampleRate.toLocaleString('en-US')} Hz` : undefined,
    channels: channelCount > 0 ? (CHANNELS[channelCount] ?? String(channelCount)) : undefined,
    verdict: verdict(test),
    microphone: label || 'The browser gives no name for this microphone.',
    processing: processing(settings),
  }
}

const FULL = {
  sampleRate: 48000,
  channelCount: 1,
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: false,
}

// `heard` is one reading after another, each a few samples long.
export const examples = [
  {
    heard: [],
    settings: FULL,
    label: 'Built-in microphone',
    output: {
      level: 'Silence',
      loudest: 'Silence',
      sampleRate: '48,000 Hz',
      channels: '1 (mono)',
      verdict: 'Listening…',
      microphone: 'Built-in microphone',
      processing: 'Echo cancellation on, noise suppression on, automatic volume off',
    },
  },
  {
    // A voice, then a pause.
    heard: [
      [0.001, -0.001],
      [0.2, -0.2, 0.2, -0.2],
      [0.002, -0.002],
    ],
    settings: { sampleRate: 44100, channelCount: 2 },
    label: 'USB headset',
    output: {
      level: '\u{2212}54 dB',
      loudest: '\u{2212}14 dB',
      sampleRate: '44,100 Hz',
      channels: '2 (stereo)',
      verdict: 'The microphone works: it picks up sound.',
      microphone: 'USB headset',
      processing: undefined,
    },
  },
  {
    heard: [[0.5, -1, 1, -0.5]],
    settings: { channelCount: 4, autoGainControl: true },
    label: '',
    output: {
      level: '\u{2212}2 dB',
      loudest: '\u{2212}2 dB',
      sampleRate: undefined,
      channels: '4',
      verdict:
        'The microphone works, but it is too loud at times: the tops of the sound are cut off. Turn its input volume down, or move away a little.',
      microphone: 'The browser gives no name for this microphone.',
      processing: 'Automatic volume on',
    },
  },
  {
    heard: [
      [0.001, -0.001],
      [0.002, -0.002],
    ],
    settings: {},
    label: 'Webcam microphone',
    output: {
      level: '\u{2212}54 dB',
      loudest: '\u{2212}54 dB',
      sampleRate: undefined,
      channels: undefined,
      verdict:
        'Only faint noise so far. Say something: the bar should jump. If it does not, the wrong microphone may be chosen, or its input volume is turned far down.',
      microphone: 'Webcam microphone',
      processing: undefined,
    },
  },
  {
    // A second of nothing at all.
    heard: Array.from({ length: 20 }, () => [0, 0]),
    settings: {},
    label: 'Headset',
    output: {
      level: 'Silence',
      loudest: 'Silence',
      sampleRate: undefined,
      channels: undefined,
      verdict:
        'Only pure silence arrives, without even the faint hiss of a live microphone. It is probably muted: by a switch on the microphone or headset, or in the sound settings of the system.',
      microphone: 'Headset',
      processing: undefined,
    },
  },
]
