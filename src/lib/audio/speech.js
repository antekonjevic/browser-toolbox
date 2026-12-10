// Reading text aloud with the voices of the device: which voices to offer, and
// how to cut a long text into pieces a voice can take.

/**
 * The voices that speak on the device itself. A voice that is not local sends
 * the text to a server to be spoken, so it is not offered.
 */
export function localVoices(voices) {
  const seen = new Set()
  return voices.filter((voice) => {
    if (!voice.localService || seen.has(voice.voiceURI)) return false
    seen.add(voice.voiceURI)
    return true
  })
}

/** "en-US" for "en_US" or "EN-us"; just the language for "en". */
const tidyTag = (tag) => tag.replace('_', '-')

const baseLanguage = (tag) => tidyTag(tag).split('-')[0].toLowerCase()

/** "English (United States)" for "en-US"; the tag itself where the browser has no name for it. */
export function languageName(tag) {
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'language', languageDisplay: 'standard' })
    return names.of(tidyTag(tag))
  } catch {
    return tag || 'Other'
  }
}

/**
 * Voices for a select box, grouped by language: [{ group, items: [{ value,
 * label }] }]. The languages of the reader (`language`, such as "en-GB") come
 * first, the others follow by name.
 */
export function voiceGroups(voices, language) {
  const own = baseLanguage(language)
  const groups = new Map()
  for (const voice of voices) {
    const group = languageName(voice.lang)
    if (!groups.has(group))
      groups.set(group, { group, own: baseLanguage(voice.lang) === own, items: [] })
    groups.get(group).items.push({ value: voice.voiceURI, label: voice.name })
  }
  return [...groups.values()]
    .sort((a, b) => b.own - a.own || a.group.localeCompare(b.group, 'en'))
    .map(({ group, items }) => ({
      group,
      items: items.sort((a, b) => a.label.localeCompare(b.label, 'en')),
    }))
}

/**
 * The voice to start with: the device's own choice when it speaks the reader's
 * language, else a voice for exactly that language, else one for the same
 * language of another country, else the device's choice, else the first.
 */
export function startVoice(voices, language) {
  const tag = tidyTag(language).toLowerCase()
  const exact = voices.filter((voice) => tidyTag(voice.lang).toLowerCase() === tag)
  const near = voices.filter((voice) => baseLanguage(voice.lang) === baseLanguage(language))
  return (
    near.find((voice) => voice.default) ??
    exact[0] ??
    near[0] ??
    voices.find((voice) => voice.default) ??
    voices[0] ??
    null
  )
}

/** A piece handed to a voice is at most this long: some voices stop in a long one. */
export const SPEECH_PART = 200

/**
 * A text cut into pieces to be spoken one after the other: [{ start, end }],
 * positions in the text. A piece ends where a sentence ends as long as that
 * fits in `most` characters, and between words where a sentence is longer.
 * Nothing but spaces is no piece.
 */
export function speechParts(text, most = SPEECH_PART) {
  const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' })
  const words = new Intl.Segmenter(undefined, { granularity: 'word' })
  // Where a piece may end: after each sentence, and inside a long one before
  // each word, so that a comma or a full stop stays with the word it follows.
  const stops = []
  for (const { segment, index } of sentences.segment(text)) {
    if (segment.length > most) {
      for (const word of words.segment(segment)) {
        if (word.isWordLike && word.index > 0) stops.push(index + word.index)
      }
    }
    stops.push(index + segment.length)
  }
  const parts = []
  let start = 0
  let end = 0
  const close = () => {
    if (text.slice(start, end).trim() !== '') parts.push({ start, end })
    start = end
  }
  for (const stop of stops) {
    if (stop - start > most && end > start) close()
    end = stop
  }
  close()
  return parts
}

/**
 * Reads the pieces of a text aloud, one after the other. `synth` is the
 * browser's speechSynthesis and `Utterance` its SpeechSynthesisUtterance.
 * `settings()` gives { voice, rate, pitch, volume } and is asked again before
 * each piece, so a change is heard from the next piece on. `onPart(index)` is
 * called when a piece is handed to the voice, `onEnd()` after the last one,
 * and `onError(code)` when the voice fails.
 */
export function createReader(synth, Utterance, { settings, onPart, onEnd, onError }) {
  // The reading that is going on. Stopping or starting another makes a new one,
  // and what the browser still reports about the old one is ignored.
  let run = null
  // Some browsers drop a piece that nothing holds on to before it has been spoken.
  let held = null

  return {
    read(text, parts) {
      synth.cancel()
      // A voice that was stopped while it was paused stays paused in some browsers.
      synth.resume()
      const mine = {}
      run = mine
      const say = (index) => {
        if (run !== mine) return
        if (index === parts.length) {
          run = null
          held = null
          onEnd()
          return
        }
        const { voice, rate, pitch, volume } = settings()
        const piece = new Utterance(text.slice(parts[index].start, parts[index].end))
        Object.assign(piece, { voice, lang: voice.lang, rate, pitch, volume })
        piece.onend = () => say(index + 1)
        piece.onerror = (event) => {
          if (run !== mine) return
          run = null
          held = null
          onError(event.error)
        }
        held = piece
        onPart(index)
        synth.speak(piece)
      }
      say(0)
    },
    pause: () => synth.pause(),
    resume: () => synth.resume(),
    stop() {
      run = null
      held = null
      synth.cancel()
    },
    /** The piece that is with the voice now, or null. */
    holding: () => held,
  }
}
