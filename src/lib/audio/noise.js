// White, pink and brown noise as samples: a few seconds that can be played in
// a loop without the seam being heard.

/** The colors of noise, with what sets each apart. */
export const NOISE_COLORS = {
  white: { name: 'White noise', slope: 0 },
  pink: { name: 'Pink noise', slope: -3 },
  brown: { name: 'Brown noise', slope: -6 },
}

// Brown noise would grow without end towards the lowest frequencies. Below
// this frequency (in hertz) it is level: no speaker plays what lies further down.
export const BROWN_LEVEL_BELOW = 40

// The filters start from silence; this many samples are thrown away first.
const WARM_UP = 8192
// The end of the loop fades into its start over this many seconds.
const SEAM = 0.1
// The loudness every color is brought to (root mean square, full scale is 1),
// and the highest peak that is let through.
const LOUDNESS = 0.18
const PEAK = 0.99

/** Samples between -1 and 1, each independent of the others. */
function white(count, random) {
  const numbers = new Uint16Array(random.bytes(count * 2).buffer)
  const samples = new Float32Array(count)
  for (let i = 0; i < count; i++) samples[i] = numbers[i] / 32767.5 - 1
  return samples
}

// Paul Kellet's filter: white noise in, pink noise out, within a twentieth of
// a decibel of 3 dB per octave over the range that is heard.
function pinken(samples) {
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  for (let i = 0; i < samples.length; i++) {
    const w = samples[i]
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856
    b4 = 0.55 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.016898
    samples[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362
    b6 = w * 0.115926
  }
}

// Each sample moves a small step from the last one towards a random value:
// 6 dB less with every octave above the frequency where it levels off.
function brownen(samples, sampleRate) {
  const step = 1 - Math.exp((-2 * Math.PI * BROWN_LEVEL_BELOW) / sampleRate)
  let last = 0
  for (let i = 0; i < samples.length; i++) {
    last += step * (samples[i] - last)
    samples[i] = last
  }
}

/**
 * Brings samples to the loudness all colors share, or to less where a peak
 * would go over full scale. Changes the samples and returns them.
 */
export function setLoudness(samples) {
  let squares = 0
  let peak = 0
  for (let i = 0; i < samples.length; i++) {
    squares += samples[i] * samples[i]
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  const gain = Math.min(LOUDNESS / Math.sqrt(squares / samples.length), PEAK / peak)
  for (let i = 0; i < samples.length; i++) samples[i] *= gain
  return samples
}

/**
 * `seconds` of noise of a color for one speaker, as samples between -1 and 1.
 * The end runs into the start, so the samples can be repeated; all colors are
 * equally loud by measure. `random` is a random source (bytes).
 */
export function noiseSamples(color, seconds, sampleRate, random) {
  const length = Math.round(seconds * sampleRate)
  const seam = Math.round(SEAM * sampleRate)
  const raw = white(WARM_UP + length + seam, random)
  if (color === 'pink') pinken(raw)
  if (color === 'brown') brownen(raw, sampleRate)
  const samples = raw.subarray(WARM_UP, WARM_UP + length)
  // What would have come after the end fades out while the start fades in.
  // The two are unrelated, so their powers add: sine and cosine keep the sum level.
  for (let i = 0; i < seam; i++) {
    const turn = ((i + 0.5) / seam) * (Math.PI / 2)
    samples[i] = samples[i] * Math.sin(turn) + raw[WARM_UP + length + i] * Math.cos(turn)
  }
  return setLoudness(samples.slice())
}

/** How long a loop of noise is, in seconds: long enough that no pattern is heard. */
export const NOISE_LOOP = 10

/** Where the volume slider of a noise page starts, in percent. */
export const NOISE_VOLUME = 60

/** After how many minutes the noise stops by itself; 0 is never. */
export const SLEEP_FIELD = {
  id: 'sleep',
  type: 'select',
  label: 'Stop by itself',
  data: [
    { value: '0', label: 'Never' },
    { value: '15', label: 'After 15 minutes' },
    { value: '30', label: 'After 30 minutes' },
    { value: '45', label: 'After 45 minutes' },
    { value: '60', label: 'After 1 hour' },
    { value: '120', label: 'After 2 hours' },
    { value: '480', label: 'After 8 hours' },
  ],
  default: '0',
}

/** A noise that stops by itself dies away over this many seconds. */
export const SLEEP_FADE = 5

/** When a noise started at `since` (milliseconds) stops by itself, or null for never. */
export const sleepEnd = (since, minutes) =>
  minutes === '0' ? null : since + Number(minutes) * 60000
