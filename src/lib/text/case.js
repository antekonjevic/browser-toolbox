// Letter case: splitting names and phrases into words, and writing them in
// another case.

/**
 * The words of a name or phrase, whatever case it is in: "parseHTTPResponse",
 * "parse_http_response" and "Parse HTTP response" all give parse, HTTP, response.
 */
export function caseWords(text) {
  return (
    text
      .replace(/['’]/g, '')
      // aB → a B, and 2B → 2 B
      .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
      // HTTPResponse → HTTP Response
      .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
  )
}

const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
const lower = (word) => word.toLowerCase()
const upper = (word) => word.toUpperCase()

export const camelCase = (text) =>
  caseWords(text)
    .map((word, index) => (index === 0 ? lower(word) : capital(word)))
    .join('')
export const pascalCase = (text) => caseWords(text).map(capital).join('')
export const snakeCase = (text) => caseWords(text).map(lower).join('_')
export const constantCase = (text) => caseWords(text).map(upper).join('_')
export const kebabCase = (text) => caseWords(text).map(lower).join('-')
export const trainCase = (text) => caseWords(text).map(capital).join('-')
export const cobolCase = (text) => caseWords(text).map(upper).join('-')

// Words that stay small inside a title: articles, short conjunctions and
// short prepositions.
const SMALL_WORDS = new Set(
  'a an and as at but by en for if in nor of on or per so the to up via vs yet'.split(' '),
)

/** Capitalizes the first letter of a word and leaves the rest as it is. */
const capitalizeFirst = (word) => word.replace(/\p{L}/u, (letter) => letter.toUpperCase())

/**
 * A headline in title case. Small words stay small unless they start or end
 * the title or follow a colon; with `every`, every word gets a capital. A word
 * that brings its own capitals (iPhone, NASA) keeps them, unless the whole
 * line is in capitals.
 */
export function titleCase(line, { every = false } = {}) {
  const shouting = !/\p{Ll}/u.test(line)
  const parts = line.split(/(\s+)/)
  const wordIndexes = parts.flatMap((part, index) => (/\S/.test(part) ? [index] : []))
  const last = wordIndexes.at(-1)
  let opens = true
  return parts
    .map((part, index) => {
      if (!/\S/.test(part)) return part
      const startsTitle = opens || index === last
      // The word after a colon, a dash or the end of a sentence opens a new part.
      opens = /[:.!?—–]["”’)]*$/.test(part)
      // A capital after the first letter: the word brings its own (iPhone, NASA).
      const inner = part.slice(part.search(/\p{L}/u) + 1)
      if (!shouting && /\p{Lu}/u.test(inner)) return part
      return part
        .toLowerCase()
        .split('-')
        .map((piece, at) => {
          const bare = piece.replace(/[^\p{L}\p{N}]/gu, '')
          const small = !every && SMALL_WORDS.has(bare) && !(startsTitle && at === 0)
          return small ? piece : capitalizeFirst(piece)
        })
        .join('-')
    })
    .join('')
}

/**
 * Text in sentence case: a capital at the start of each sentence and line,
 * and for the word "I". With `keepCapitals`, words written in capitals (NASA)
 * stay that way, unless the whole text is in capitals.
 */
export function sentenceCase(text, { keepCapitals = false } = {}) {
  const keep = keepCapitals && /\p{Ll}/u.test(text)
  const lowered = keep
    ? text.replace(/[\p{L}\p{N}'’]+/gu, (word) =>
        /^\p{Lu}[\p{Lu}\p{N}]+$/u.test(word) ? word : word.toLowerCase(),
      )
    : text.toLowerCase()
  return (
    lowered
      // The first letter of the text, of each line, and after . ! ? or …
      .replace(
        /(^|[\n\r]|[.!?…]["”’)]*\s+)(["“‘(]*)(\p{Ll})/gu,
        (_, before, opening, letter) => before + opening + letter.toUpperCase(),
      )
      .replace(/(?<![\p{L}\p{N}'’])i(?=['’](m|ll|ve|d)\b|(?![\p{L}\p{N}'’]))/gu, 'I')
  )
}
