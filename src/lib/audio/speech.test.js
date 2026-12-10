import { describe, expect, it } from 'vitest'
import {
  SPEECH_PART,
  createReader,
  languageName,
  localVoices,
  speechParts,
  startVoice,
  voiceGroups,
} from './speech.js'

const voice = (name, lang, more = {}) => ({
  name,
  lang,
  voiceURI: `uri:${name}`,
  localService: true,
  default: false,
  ...more,
})

describe('localVoices', () => {
  it('keeps the voices that speak on the device', () => {
    const voices = [
      voice('Samantha', 'en-US'),
      voice('Google US English', 'en-US', { localService: false }),
      voice('Anna', 'de-DE'),
    ]
    expect(localVoices(voices).map(({ name }) => name)).toEqual(['Samantha', 'Anna'])
    expect(localVoices([])).toEqual([])
  })

  it('lists a voice the browser reports twice only once', () => {
    const voices = [voice('Samantha', 'en-US'), voice('Samantha', 'en-US'), voice('Anna', 'de-DE')]
    expect(localVoices(voices)).toHaveLength(2)
  })
})

describe('languageName', () => {
  it('names a language and its country', () => {
    expect(languageName('en-US')).toBe('English (United States)')
    expect(languageName('de-DE')).toBe('German (Germany)')
    expect(languageName('hr')).toBe('Croatian')
    expect(languageName('en_GB')).toBe('English (United Kingdom)')
    expect(languageName('zh-Hans-CN')).toBe('Chinese (Simplified, China)')
  })

  it('falls back to the tag where there is no name', () => {
    expect(languageName('not a tag')).toBe('not a tag')
    expect(languageName('')).toBe('Other')
  })
})

describe('voiceGroups', () => {
  const voices = [
    voice('Zoe', 'en-US'),
    voice('Anna', 'de-DE'),
    voice('Daniel', 'en-GB'),
    voice('Alex', 'en-US'),
    voice('Thomas', 'fr-FR'),
  ]

  it('groups by language, with the reader\u{2019}s languages first', () => {
    expect(voiceGroups(voices, 'en-GB')).toEqual([
      { group: 'English (United Kingdom)', items: [{ value: 'uri:Daniel', label: 'Daniel' }] },
      {
        group: 'English (United States)',
        items: [
          { value: 'uri:Alex', label: 'Alex' },
          { value: 'uri:Zoe', label: 'Zoe' },
        ],
      },
      { group: 'French (France)', items: [{ value: 'uri:Thomas', label: 'Thomas' }] },
      { group: 'German (Germany)', items: [{ value: 'uri:Anna', label: 'Anna' }] },
    ])
    expect(voiceGroups(voices, 'de').map(({ group }) => group)[0]).toBe('German (Germany)')
  })

  it('reads the tags of Android, written with an underscore', () => {
    const groups = voiceGroups([voice('Pixel', 'en_US'), voice('Anna', 'de_DE')], 'EN-us')
    expect(groups.map(({ group }) => group)).toEqual([
      'English (United States)',
      'German (Germany)',
    ])
  })
})

describe('startVoice', () => {
  const voices = [
    voice('Anna', 'de-DE'),
    voice('Daniel', 'en-GB'),
    voice('Samantha', 'en-US', { default: true }),
    voice('Karen', 'en-AU'),
  ]

  it('takes the device\u{2019}s own choice when it speaks the reader\u{2019}s language', () => {
    expect(startVoice(voices, 'en-GB').name).toBe('Samantha')
  })

  it('else takes a voice for exactly the language, then one for the same language elsewhere', () => {
    const plain = voices.map((each) => ({ ...each, default: false }))
    expect(startVoice(plain, 'en-AU').name).toBe('Karen')
    expect(startVoice(plain, 'en_au').name).toBe('Karen')
    expect(startVoice(plain, 'en-NZ').name).toBe('Daniel')
    expect(startVoice(plain, 'de').name).toBe('Anna')
  })

  it('else takes the device\u{2019}s choice, or the first voice there is', () => {
    expect(startVoice(voices, 'ja-JP').name).toBe('Samantha')
    expect(startVoice([voice('Anna', 'de-DE'), voice('Thomas', 'fr-FR')], 'ja-JP').name).toBe(
      'Anna',
    )
    expect(startVoice([], 'en-US')).toBeNull()
  })
})

describe('speechParts', () => {
  const pieces = (text, most) =>
    speechParts(text, most).map(({ start, end }) => text.slice(start, end))

  it('keeps a short text whole', () => {
    expect(pieces('Hello there. How are you?')).toEqual(['Hello there. How are you?'])
    expect(SPEECH_PART).toBe(200)
  })

  it('ends a piece where a sentence ends', () => {
    const text = 'One two three. Four five six. Seven eight nine.'
    expect(pieces(text, 32)).toEqual(['One two three. Four five six. ', 'Seven eight nine.'])
    expect(pieces(text, 17)).toEqual(['One two three. ', 'Four five six. ', 'Seven eight nine.'])
  })

  it('cuts a sentence that is too long before a word', () => {
    const text = 'alpha beta gamma delta epsilon zeta eta theta'
    expect(pieces(text, 18)).toEqual(['alpha beta gamma ', 'delta epsilon ', 'zeta eta theta'])
    expect(pieces('One, two, three. Four!', 10)).toEqual(['One, two, ', 'three. ', 'Four!'])
  })

  it('leaves a word longer than a piece whole', () => {
    expect(pieces('a pneumonoultramicroscopic word', 10)).toEqual([
      'a ',
      'pneumonoultramicroscopic ',
      'word',
    ])
  })

  it('covers the whole text, in order', () => {
    const text = 'First.\n\nSecond line here!   Third? ' + 'word '.repeat(60) + 'End.'
    const parts = speechParts(text, 50)
    expect(parts[0].start).toBe(0)
    expect(parts.at(-1).end).toBe(text.length)
    parts.slice(1).forEach((part, i) => expect(part.start).toBe(parts[i].end))
    parts.forEach(({ start, end }) => expect(end - start).toBeLessThanOrEqual(50))
  })

  it('has no piece for nothing but spaces', () => {
    expect(speechParts('')).toEqual([])
    expect(speechParts('  \n\t ')).toEqual([])
    expect(pieces('Hi.\n' + ' '.repeat(30) + '\nYo.', 10)).toEqual(['Hi.\n', 'Yo.'])
  })

  it('cuts text written without spaces between its words', () => {
    const text =
      '\u{4eca}\u{65e5}\u{306f}\u{3044}\u{3044}\u{5929}\u{6c17}\u{3067}\u{3059}\u{306d}'.repeat(5)
    const parts = pieces(text, 12)
    expect(parts.join('')).toBe(text)
    expect(parts.length).toBeGreaterThan(3)
    parts.forEach((part) => expect(part.length).toBeLessThanOrEqual(12))
  })
})

describe('createReader', () => {
  /** A voice that speaks when the test says so. */
  function setUp() {
    const said = []
    const log = []
    const synth = {
      speak: (piece) => said.push(piece),
      cancel: () => log.push('cancel'),
      pause: () => log.push('pause'),
      resume: () => log.push('resume'),
    }
    class Utterance {
      constructor(text) {
        this.text = text
      }
    }
    const now = { voice: voice('Samantha', 'en-US'), rate: 1, pitch: 1, volume: 1 }
    const reader = createReader(synth, Utterance, {
      settings: () => now,
      onPart: (index) => log.push(`part ${index}`),
      onEnd: () => log.push('end'),
      onError: (code) => log.push(`error ${code}`),
    })
    return { reader, said, log, now, Utterance }
  }
  const TEXT = 'One. Two. Three.'
  const PARTS = [
    { start: 0, end: 5 },
    { start: 5, end: 10 },
    { start: 10, end: 16 },
  ]

  it('hands the pieces to the voice one after the other', () => {
    const { reader, said, log, Utterance } = setUp()
    reader.read(TEXT, PARTS)
    expect(log).toEqual(['cancel', 'resume', 'part 0'])
    expect(said).toHaveLength(1)
    expect(said[0]).toBeInstanceOf(Utterance)
    expect(said[0]).toMatchObject({ text: 'One. ', lang: 'en-US', rate: 1, pitch: 1, volume: 1 })
    expect(said[0].voice.name).toBe('Samantha')
    expect(reader.holding()).toBe(said[0])
    said[0].onend()
    said[1].onend()
    expect(said.map(({ text }) => text)).toEqual(['One. ', 'Two. ', 'Three.'])
    expect(log).toEqual(['cancel', 'resume', 'part 0', 'part 1', 'part 2'])
    said[2].onend()
    expect(log.at(-1)).toBe('end')
    expect(reader.holding()).toBeNull()
  })

  it('takes changed settings from the next piece on', () => {
    const { reader, said, now } = setUp()
    reader.read(TEXT, PARTS)
    now.rate = 1.5
    now.voice = voice('Anna', 'de-DE')
    said[0].onend()
    expect(said[0]).toMatchObject({ rate: 1, lang: 'en-US' })
    expect(said[1]).toMatchObject({ rate: 1.5, lang: 'de-DE' })
  })

  it('stops, and ignores what the browser still says about the piece that was cut off', () => {
    const { reader, said, log } = setUp()
    reader.read(TEXT, PARTS)
    reader.stop()
    expect(log).toEqual(['cancel', 'resume', 'part 0', 'cancel'])
    expect(reader.holding()).toBeNull()
    // Browsers end a cut-off piece with an error or with an ordinary end.
    said[0].onerror({ error: 'interrupted' })
    said[0].onend()
    expect(said).toHaveLength(1)
    expect(log).toHaveLength(4)
  })

  it('starts over when it is asked to read while it reads', () => {
    const { reader, said, log } = setUp()
    reader.read(TEXT, PARTS)
    reader.read('Again.', [{ start: 0, end: 6 }])
    said[0].onend()
    expect(said.map(({ text }) => text)).toEqual(['One. ', 'Again.'])
    said[1].onend()
    expect(log).toEqual(['cancel', 'resume', 'part 0', 'cancel', 'resume', 'part 0', 'end'])
  })

  it('says when the voice fails, and reads no further', () => {
    const { reader, said, log } = setUp()
    reader.read(TEXT, PARTS)
    said[0].onerror({ error: 'synthesis-failed' })
    said[0].onend()
    expect(log).toEqual(['cancel', 'resume', 'part 0', 'error synthesis-failed'])
    expect(said).toHaveLength(1)
    expect(reader.holding()).toBeNull()
  })

  it('pauses and goes on', () => {
    const { reader, log } = setUp()
    reader.read(TEXT, PARTS)
    reader.pause()
    reader.resume()
    expect(log.slice(3)).toEqual(['pause', 'resume'])
  })

  it('ends at once when there is nothing to read', () => {
    const { reader, said, log } = setUp()
    reader.read('', [])
    expect(said).toHaveLength(0)
    expect(log).toEqual(['cancel', 'resume', 'end'])
  })
})
