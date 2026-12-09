// A JavaScript regular expression, piece by piece, in words.

const CLASSES = {
  d: 'a digit (0 to 9)',
  D: 'any character but a digit',
  w: 'a letter, digit or underscore',
  W: 'any character but a letter, digit or underscore',
  s: 'a space, tab or line break',
  S: 'any character but a space, tab or line break',
}
const CONTROLS = {
  t: 'a tab',
  n: 'a line break (LF)',
  r: 'a carriage return (CR)',
  f: 'a form feed',
  v: 'a vertical tab',
}
// [how it opens, what it means, what its closing bracket ends]
const GROUPS = [
  ['(?:', 'a group that is not captured', 'the group'],
  ['(?=', 'followed by (the text is looked at, not taken)', 'the look-ahead'],
  ['(?!', 'not followed by', 'the look-ahead'],
  ['(?<=', 'preceded by (the text is looked at, not taken)', 'the look-behind'],
  ['(?<!', 'not preceded by', 'the look-behind'],
]

export const FLAGS = {
  g: 'find every match, not only the first',
  i: 'upper and lower case count as the same',
  m: '^ and $ also match at the start and end of every line',
  s: 'the dot matches line breaks too',
  u: 'Unicode mode: characters outside the basic plane count as one, and \\p{…} works',
  v: 'Unicode sets mode: as u, with set operations inside [ ]',
  y: 'sticky: a match must start exactly where the last one ended',
  d: 'the positions of the groups are recorded too',
}

const quoted = (text) => `"${text}"`
const named = (char) => (char === ' ' ? 'a space' : `the character ${quoted(char)}`)
const codePoint = (hex) =>
  `the character U+${hex.toUpperCase().padStart(4, '0')} (${quoted(String.fromCodePoint(parseInt(hex, 16)))})`

/** One escape, starting at its backslash: how long it is and what it means. */
function readEscape(pattern, at, inSet) {
  const next = pattern[at + 1] ?? ''
  const rest = pattern.slice(at + 1)
  let match
  if (next === '') return { length: 1, meaning: 'a backslash with nothing after it' }
  if (next in CLASSES) return { length: 2, meaning: CLASSES[next] }
  if (next in CONTROLS) return { length: 2, meaning: CONTROLS[next] }
  if (next === 'b') return { length: 2, meaning: inSet ? 'a backspace' : 'a word boundary' }
  if (next === 'B') return { length: 2, meaning: 'not a word boundary' }
  if ((match = /^[1-9]\d*/.exec(rest)) && !inSet) {
    return { length: 1 + match[0].length, meaning: `the same text as group ${match[0]} matched` }
  }
  if (next === '0') return { length: 2, meaning: 'a NUL character' }
  if ((match = /^k<([^>]+)>/.exec(rest))) {
    return {
      length: 1 + match[0].length,
      meaning: `the same text as the group ${quoted(match[1])} matched`,
    }
  }
  if (
    (match =
      /^x([0-9a-f]{2})/i.exec(rest) ??
      /^u\{([0-9a-f]{1,6})\}/i.exec(rest) ??
      /^u([0-9a-f]{4})/i.exec(rest))
  ) {
    const known = parseInt(match[1], 16) <= 0x10ffff
    return {
      length: 1 + match[0].length,
      meaning: known ? codePoint(match[1]) : 'a character',
      char: known ? String.fromCodePoint(parseInt(match[1], 16)) : undefined,
    }
  }
  if ((match = /^c([a-z])/i.exec(rest))) {
    return { length: 3, meaning: `the control character Ctrl+${match[1].toUpperCase()}` }
  }
  if ((match = /^([pP])\{([^}]*)\}/.exec(rest))) {
    return {
      length: 1 + match[0].length,
      meaning: `a character ${match[1] === 'p' ? 'with' : 'without'} the Unicode property ${match[2]}`,
    }
  }
  return { length: 2, meaning: named(next), literal: next }
}

/** Where the set that opens at `at` closes. Sets nest only in Unicode sets mode. */
function setEnd(pattern, at, nested) {
  let depth = 0
  for (let i = at; i < pattern.length; i++) {
    if (pattern[i] === '\\') i++
    else if (pattern[i] === '[' && (nested || i === at)) depth++
    else if (pattern[i] === ']' && --depth === 0) return i + 1
  }
  return pattern.length
}

function explainSet(token, nested) {
  const negated = token.startsWith('[^')
  const body = token.slice(negated ? 2 : 1, token.endsWith(']') ? -1 : undefined)
  if (body === '') {
    return negated ? 'any character, line breaks too' : 'nothing: an empty set never matches'
  }
  const start = negated ? 'any character except' : 'one of'
  if (nested && /\[|--|&&/.test(body)) return `${start} the characters this set works out to`
  const items = []
  const literals = []
  const flush = () => {
    if (literals.length > 0) items.push(literals.splice(0).map(quoted).join(', '))
  }
  for (let i = 0; i < body.length;) {
    let length = 1
    let literal = body[i]
    let meaning
    let char
    if (body[i] === '\\') {
      ;({ length, meaning, literal, char } = readEscape(body, i, true))
    }
    // A range: a character, a hyphen and another character.
    const second = body[i + length + 1] === '\\' ? readEscape(body, i + length + 1, true) : null
    const from = literal ?? char
    const to = second ? (second.literal ?? second.char) : body[i + length + 1]
    if (from !== undefined && body[i + length] === '-' && to !== undefined) {
      flush()
      items.push(`${quoted(from)} to ${quoted(to)}`)
      i += length + 1 + (second?.length ?? 1)
      continue
    }
    if (literal !== undefined) literals.push(literal)
    else {
      flush()
      items.push(meaning)
    }
    i += length
  }
  flush()
  return `${start}: ${items.join(', ')}`
}

function readQuantifier(pattern, at) {
  const match = /^(?:[*+?]|\{(\d+)(,(\d*))?\})\??/.exec(pattern.slice(at))
  if (!match) return null
  const [token, min, comma, max] = match
  const lazy = token.length > 1 && token.endsWith('?')
  let times
  if (token[0] === '*') times = 'zero or more times'
  else if (token[0] === '+') times = 'one or more times'
  else if (token[0] === '?') times = 'optional'
  else if (!comma) times = min === '1' ? 'once' : `${min} times`
  else if (max === '') times = `${min} or more times`
  else times = `${min} to ${max} times`
  return { token, meaning: lazy ? `${times}, as few as possible` : times }
}

/**
 * The pieces of a pattern as [{ depth, token, meaning }], in order. `depth`
 * counts the groups a piece is inside. The pattern should be a valid one;
 * anything unexpected is read as plain characters.
 */
export function explainRegex(pattern, flags = '') {
  const lines = []
  const open = []
  let groups = 0
  // Plain characters in a row, as [how each is written, what it is].
  let run = []
  // Whether the piece before this one is something that can be repeated.
  let atom = false
  const add = (token, meaning, depth = open.length) => lines.push({ depth, token, meaning })
  const flush = () => {
    if (run.length === 0) return
    const text = run.map(([, char]) => char).join('')
    add(
      run.map(([token]) => token).join(''),
      run.length === 1 ? named(text) : `the text ${quoted(text)}`,
    )
    run = []
  }

  for (let i = 0; i < pattern.length;) {
    const char = pattern[i]
    const quantifier = atom ? readQuantifier(pattern, i) : null
    if (quantifier) {
      // Of a run of plain characters, only the last one is repeated.
      const last = run.pop()
      flush()
      if (last) run = [last]
      flush()
      const line = lines.at(-1)
      line.token += quantifier.token
      line.meaning += `, ${quantifier.meaning}`
      i += quantifier.token.length
      atom = false
      continue
    }
    if (char === '\\') {
      const { length, meaning, literal } = readEscape(pattern, i, false)
      if (literal !== undefined) run.push([pattern.slice(i, i + length), literal])
      else {
        flush()
        add(pattern.slice(i, i + length), meaning)
      }
      i += length
      atom = true
      continue
    }
    if (!'^$.|()['.includes(char)) {
      // A whole character, also when it takes two code units.
      const whole = String.fromCodePoint(pattern.codePointAt(i))
      run.push([whole, whole])
      i += whole.length
      atom = true
      continue
    }
    flush()
    atom = char === '.' || char === '[' || char === ')'
    if (char === '^') {
      add('^', flags.includes('m') ? 'the start of a line' : 'the start of the text')
    } else if (char === '$') {
      add('$', flags.includes('m') ? 'the end of a line' : 'the end of the text')
    } else if (char === '.') {
      add('.', flags.includes('s') ? 'any character' : 'any character except a line break')
    } else if (char === '|') {
      add('|', 'or', Math.max(0, open.length - 1))
    } else if (char === '[') {
      const end = setEnd(pattern, i, flags.includes('v'))
      const token = pattern.slice(i, end)
      add(token, explainSet(token, flags.includes('v')))
      i = end
      continue
    } else if (char === '(') {
      const rest = pattern.slice(i)
      const special = GROUPS.find(([start]) => rest.startsWith(start))
      const name = /^\(\?<([^>=!][^>]*)>/.exec(rest)
      const modifiers = /^\(\?([a-z]*(?:-[a-z]+)?):/.exec(rest)
      let token = '('
      let meaning = `group ${groups + 1}`
      let closes = meaning
      if (special) [token, meaning, closes] = special
      else if (modifiers) {
        ;[token, meaning, closes] = [
          modifiers[0],
          `a group with its own flags (${modifiers[1]})`,
          'the group',
        ]
      } else {
        groups++
        if (name) [token, meaning] = [name[0], `${meaning}, named ${quoted(name[1])}`]
      }
      add(token, `${meaning}:`)
      open.push(closes)
      i += token.length
      continue
    } else {
      const closes = open.pop()
      add(')', closes ? `end of ${closes}` : named(')'))
    }
    i++
  }
  flush()
  return lines
}

/** The explanation as lines of text: the piece, then what it means. */
export function formatExplanation(lines) {
  const width = Math.min(
    24,
    Math.max(0, ...lines.map(({ depth, token }) => depth * 2 + token.length)),
  )
  return lines
    .map(
      ({ depth, token, meaning }) => `${`${'  '.repeat(depth)}${token}`.padEnd(width)}  ${meaning}`,
    )
    .join('\n')
}
