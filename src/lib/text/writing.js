// Rules of thumb for checking English writing: passive voice and filler words.
import { WORD } from './english.js'

const BE = new Set(
  `am is are was were be been being isn't aren't wasn't weren't i'm you're we're they're`.split(
    ' ',
  ),
)

// Words that may stand between "was" and the participle: "was not even told".
const ADVERBS = new Set(
  `not never also always often just already still even ever soon now then well yet quite very so
  too both all each once again`.split(/\s+/),
)

// Past participles that do not end in -ed. Verbs that take no object (gone, come) are left out.
const IRREGULAR = new Set(
  `awoken beaten begun bent bet bitten bled blown born borne bought bound bred broken brought
  built burnt caught chosen cut dealt done drawn driven drunk eaten fed felt forbidden forgiven
  forgotten fought found frozen given ground grown heard held hidden hit hung hurt kept known
  laid led left lent let lit lost made meant met overcome overtaken paid put read rebuilt redone
  rewritten ridden rung said seen sent set sewn shaken shot shown shut sold sought sown spent
  split spoken spread stolen struck stuck stung sung sunk sworn swept taken taught thought
  thrown told torn understood undone withdrawn woken won worn wound woven written`.split(/\s+/),
)

// Words in -ed that describe a state more often than something done to the subject.
const NOT_PARTICIPLES = new Set(
  `ashamed bed bored delighted excited hundred interested kindred married naked pleased red
  sacred scared shed supposed tired wicked worried`.split(/\s+/),
)

const plain = (word) => word.toLowerCase().replaceAll('’', "'")

const isParticiple = (word) =>
  IRREGULAR.has(word) ||
  (/^[a-z]{2,}ed$/.test(word) && !/eed$/.test(word) && !NOT_PARTICIPLES.has(word))

/**
 * Passive constructions in a text: a form of "to be", then at most two
 * adverbs, then a past participle ("was not written"). Returns
 * [{ from, to, phrase }] in reading order.
 */
export function findPassive(text) {
  const tokens = Array.from(text.matchAll(WORD), (match) => ({
    word: plain(match[0]),
    from: match.index,
    to: match.index + match[0].length,
  }))
  // Only space may separate the words: a comma or a full stop ends the construction.
  const joined = (i) => /^\s+$/.test(text.slice(tokens[i - 1].to, tokens[i].from))
  const found = []
  for (let i = 0; i < tokens.length; i++) {
    if (!BE.has(tokens[i].word)) continue
    let next = i + 1
    // "is being built": the second form of "to be" belongs to the same construction.
    if (tokens[next]?.word === 'being' && joined(next)) next++
    for (let adverbs = 0; adverbs < 2 && next < tokens.length && joined(next); adverbs++) {
      if (!ADVERBS.has(tokens[next].word) && !tokens[next].word.endsWith('ly')) break
      next++
    }
    if (next < tokens.length && joined(next) && isParticiple(tokens[next].word)) {
      const [from, to] = [tokens[i].from, tokens[next].to]
      found.push({ from, to, phrase: text.slice(from, to).replace(/\s+/g, ' ').toLowerCase() })
      i = next
    }
  }
  return found
}

/** How many sentences a text has, and how many of them hold one of the found places. */
export function sentencesWith(text, found) {
  let sentences = 0
  let holding = 0
  let next = 0
  for (const part of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
    if (!/\p{L}/u.test(part.segment)) continue
    sentences++
    const end = part.index + part.segment.length
    const before = next
    while (next < found.length && found[next].from < end) next++
    if (next > before) holding++
  }
  return { sentences, holding }
}

/** Words and phrases that usually add length and no meaning. */
export const FILLERS = `actually, basically, literally, really, very, quite, rather, somewhat, just,
  simply, totally, completely, absolutely, definitely, certainly, probably, obviously, clearly,
  essentially, honestly, frankly, personally, virtually, practically, generally, perhaps, maybe,
  pretty much, kind of, sort of, a bit, a little bit, in order to, due to the fact that,
  the fact that, at the end of the day, needless to say, for what it's worth,
  as a matter of fact, at this point in time, at the present time, it is important to note that,
  it should be noted that, i think, i believe, i feel, in my opinion, you know, i mean,
  that said, to be honest, in terms of, with regard to, each and every, first and foremost,
  as you know, for all intents and purposes, in the event that, it goes without saying`
  .split(',')
  .map((phrase) => phrase.trim().replace(/\s+/g, ' '))

// Longer phrases first, so "a little bit" wins over "a bit" where both could match.
const FILLER = new RegExp(
  `(?<![\\p{L}\\p{N}'’])(?:${[...FILLERS]
    .sort((a, b) => b.length - a.length)
    .map((phrase) => phrase.replaceAll("'", "['’]").replaceAll(' ', '\\s+'))
    .join('|')})(?![\\p{L}\\p{N}'’])`,
  'giu',
)

/** Filler words and phrases in a text: [{ from, to, phrase }] in reading order. */
export function findFillers(text) {
  return Array.from(text.matchAll(FILLER), (match) => ({
    from: match.index,
    to: match.index + match[0].length,
    phrase: plain(match[0]).replace(/\s+/g, ' '),
  }))
}
