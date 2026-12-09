// Query strings (the part of a web address after "?") and JSON, in both directions.
import { ToolError } from '#toolkit/tool-error.js'

function decode(text) {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '))
  } catch {
    throw new ToolError(
      `“${text}” has a % that is not followed by a valid code. A literal percent sign is written %25.`,
    )
  }
}

/** The name=value pairs of a query string, decoded, in order. A whole address may be given. */
export function queryPairs(text) {
  let query = text.trim()
  // Of a whole address, only the part between "?" and "#" counts.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(query) || query.includes('?')) {
    query = query.includes('?') ? query.slice(query.indexOf('?') + 1) : ''
  }
  query = query.split('#')[0]
  return query
    .split(/[&;]/)
    .filter((pair) => pair !== '')
    .map((pair) => {
      const at = pair.indexOf('=')
      return at === -1
        ? [decode(pair), '']
        : [decode(pair.slice(0, at)), decode(pair.slice(at + 1))]
    })
}

const typed = (value) => {
  if (value === 'true' || value === 'false') return value === 'true'
  if (value === 'null') return null
  return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value) && Number.isFinite(Number(value))
    ? Number(value)
    : value
}

/**
 * Pairs as one value for JSON. A name that comes more than once becomes a
 * list. With `nested`, brackets build objects and lists: user[name]=Ada,
 * tag[]=a, item[0]=a. With `types`, numbers, true, false and null are values.
 */
export function pairsToValue(pairs, { nested = true, types = false } = {}) {
  const root = {}
  for (const [name, text] of pairs) {
    const value = types ? typed(text) : text
    const keys = [name]
    const bracketed = nested && /^([^[\]]+)((?:\[[^[\]]*\])+)$/.exec(name)
    if (bracketed) {
      keys.splice(0, 1, bracketed[1], ...bracketed[2].slice(1, -1).split(']['))
    }
    let target = root
    keys.forEach((key, i) => {
      const last = i === keys.length - 1
      const next = keys[i + 1]
      // "[]" adds to a list; in an object it takes the next free number.
      const slot =
        key === '' ? (Array.isArray(target) ? target.length : Object.keys(target).length) : key
      if (!last) {
        if (typeof target[slot] !== 'object' || target[slot] === null) {
          target[slot] = next === '' || /^\d+$/.test(next) ? [] : {}
        }
        target = target[slot]
      } else if (key !== '' && Object.hasOwn(target, slot) && !Array.isArray(target)) {
        // The same name again: both values are kept.
        target[slot] = Array.isArray(target[slot])
          ? [...target[slot], value]
          : [target[slot], value]
      } else target[slot] = value
    })
  }
  return root
}

const ARRAY_KEYS = {
  repeat: (name) => name,
  brackets: (name) => `${name}[]`,
  indices: (name, i) => `${name}[${i}]`,
}

/**
 * A JSON object as a query string. Nested objects use brackets
 * (user[name]=Ada); `arrays` says how a list is written: "repeat" (tag=a&tag=b),
 * "brackets" (tag[]=a), "indices" (tag[0]=a) or "comma" (tag=a,b).
 */
export function valueToQuery(value, { arrays = 'repeat', plus = false } = {}) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ToolError('A query string needs a JSON object: names and values inside { }.')
  }
  const encode = (text) => {
    const encoded = encodeURIComponent(text)
    return plus ? encoded.replace(/%20/g, '+') : encoded
  }
  const text = (item) => (item === null ? '' : String(item))
  const pairs = []
  const add = (name, item) => {
    if (Array.isArray(item)) {
      const plain = item.every((one) => typeof one !== 'object' || one === null)
      if (arrays === 'comma' && plain)
        pairs.push(`${name}=${item.map((one) => encode(text(one))).join(',')}`)
      // A list of objects needs its positions, or the objects would run together.
      else item.forEach((one, i) => add(plain ? ARRAY_KEYS[arrays](name, i) : `${name}[${i}]`, one))
    } else if (typeof item === 'object' && item !== null) {
      for (const [key, inner] of Object.entries(item)) add(`${name}[${encode(key)}]`, inner)
    } else pairs.push(`${name}=${encode(text(item))}`)
  }
  for (const [key, item] of Object.entries(value)) add(encode(key), item)
  return pairs.join('&')
}
