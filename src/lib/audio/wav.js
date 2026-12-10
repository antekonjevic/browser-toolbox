// Sound as a WAV file: the plainest kind, which every player opens.

/**
 * A WAV file (one channel, 16 bits a sample) of samples between -1 and 1.
 * What lies outside that range is cut off at full scale.
 */
export function wavBytes(samples, sampleRate) {
  const size = samples.length * 2
  const bytes = new Uint8Array(44 + size)
  const view = new DataView(bytes.buffer)
  const text = (at, word) =>
    [...word].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + size, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true) // the length of this block
  view.setUint16(20, 1, true) // plain samples, not compressed
  view.setUint16(22, 1, true) // channels
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true) // bytes a second
  view.setUint16(32, 2, true) // bytes for one sample of every channel
  view.setUint16(34, 16, true) // bits a sample
  text(36, 'data')
  view.setUint32(40, size, true)
  samples.forEach((sample, i) => {
    const level = Math.max(-1, Math.min(1, sample))
    view.setInt16(44 + i * 2, Math.round(level * 32767), true)
  })
  return bytes
}
