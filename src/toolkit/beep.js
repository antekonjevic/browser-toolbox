/**
 * Short tones through the speakers, for a timer that ends. Browsers allow
 * sound only after a click, so `prime` is called from the click that starts
 * the timer; `play` then works later, without one. Where there is no sound at
 * all, both do nothing.
 */
export function createBeeper(Context = globalThis.AudioContext) {
  let context = null
  return {
    prime() {
      if (!Context) return
      context ??= new Context()
      if (context.state === 'suspended') context.resume()
    },
    play(count = 3) {
      if (!context) return
      for (let i = 0; i < count; i++) {
        const at = context.currentTime + i * 0.4
        const tone = context.createOscillator()
        const volume = context.createGain()
        tone.frequency.value = 880
        // A quick fade in and out: a tone cut off sharply clicks.
        volume.gain.setValueAtTime(0.0001, at)
        volume.gain.exponentialRampToValueAtTime(0.3, at + 0.02)
        volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.3)
        tone.connect(volume)
        volume.connect(context.destination)
        tone.start(at)
        tone.stop(at + 0.32)
      }
    },
    close() {
      context?.close()
      context = null
    },
  }
}
