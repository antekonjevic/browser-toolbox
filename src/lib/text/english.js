// English word lists and rules of thumb for the writing tools.

/** Words too common to say anything about a text. */
export const STOP_WORDS = new Set(
  `a about above after again against all am an and any are as at be because been before being
  below between both but by can could did do does doing down during each few for from further
  had has have having he her here hers herself him himself his how i if in into is it its itself
  just me more most my myself no nor not now of off on once only or other our ours ourselves out
  over own same she should so some such than that the their theirs them themselves then there
  these they this those through to too under until up very was we were what when where which
  while who whom why will with would you your yours yourself yourselves
  don't doesn't didn't isn't aren't wasn't weren't won't wouldn't can't couldn't shouldn't
  i'm i've i'll i'd you're you've you'll he's she's it's we're we've they're they've that's
  there's what's let's also may might must shall us`
    .split(/\s+/)
    .filter(Boolean),
)

/** The words of a text: letters and digits, with apostrophes and hyphens inside. */
export const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu

/** The words of a text in lowercase, with straight apostrophes. */
export function words(text) {
  return (text.match(WORD) ?? []).map((word) => word.toLowerCase().replaceAll('’', "'"))
}

/**
 * A count of the syllables in an English word, by rule of thumb: groups of
 * vowels, without the silent endings (-e, -es, -ed). Good enough for
 * readability scores, where errors average out over a text.
 */
export function syllables(word) {
  const letters = word.toLowerCase().replace(/[^a-z]/g, '')
  if (letters.length <= 3) return 1
  const groups = letters
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '')
    .match(/[aeiouy]{1,2}/g)
  return groups ? groups.length : 1
}
