// Punycode (RFC 3492) and its use in internationalized domain names, where
// each non-ASCII label becomes "xn--" plus its Punycode.
import { ToolError } from '#toolkit/tool-error.js'

const BASE = 36
const T_MIN = 1
const T_MAX = 26
const SKEW = 38
const DAMP = 700
const INITIAL_BIAS = 72
const INITIAL_N = 128

function adapt(delta, points, first) {
  delta = first ? Math.floor(delta / DAMP) : delta >> 1
  delta += Math.floor(delta / points)
  let k = 0
  while (delta > ((BASE - T_MIN) * T_MAX) >> 1) {
    delta = Math.floor(delta / (BASE - T_MIN))
    k += BASE
  }
  return k + Math.floor(((BASE - T_MIN + 1) * delta) / (delta + SKEW))
}

const digitChar = (d) => String.fromCharCode(d < 26 ? 97 + d : 22 + d)

function digitValue(char) {
  const code = char.charCodeAt(0)
  if (code >= 48 && code <= 57) return code - 22
  if (code >= 65 && code <= 90) return code - 65
  if (code >= 97 && code <= 122) return code - 97
  return BASE
}

const threshold = (k, bias) => (k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias)

/** Encodes a string of Unicode characters as Punycode. */
export function encodePunycode(input) {
  const points = Array.from(input, (char) => char.codePointAt(0))
  let output = points
    .filter((p) => p < 0x80)
    .map((p) => String.fromCharCode(p))
    .join('')
  const basic = output.length
  let handled = basic
  if (basic > 0) output += '-'
  let n = INITIAL_N
  let delta = 0
  let bias = INITIAL_BIAS
  while (handled < points.length) {
    const m = Math.min(...points.filter((p) => p >= n))
    delta += (m - n) * (handled + 1)
    n = m
    for (const p of points) {
      if (p < n) delta++
      if (p === n) {
        let q = delta
        for (let k = BASE; ; k += BASE) {
          const t = threshold(k, bias)
          if (q < t) break
          output += digitChar(t + ((q - t) % (BASE - t)))
          q = Math.floor((q - t) / (BASE - t))
        }
        output += digitChar(q)
        bias = adapt(delta, handled + 1, handled === basic)
        delta = 0
        handled++
      }
    }
    delta++
    n++
  }
  return output
}

/** Decodes Punycode back to Unicode. */
export function decodePunycode(input) {
  const invalid = () => new ToolError(`“${input}” is not valid Punycode.`)
  const split = input.lastIndexOf('-')
  const points = split > 0 ? Array.from(input.slice(0, split), (c) => c.charCodeAt(0)) : []
  if (points.some((p) => p >= 0x80)) throw invalid()
  let n = INITIAL_N
  let i = 0
  let bias = INITIAL_BIAS
  for (let pos = split > 0 ? split + 1 : 0; pos < input.length;) {
    const oldI = i
    let w = 1
    for (let k = BASE; ; k += BASE) {
      if (pos >= input.length) throw invalid()
      const digit = digitValue(input[pos++])
      if (digit >= BASE) throw invalid()
      i += digit * w
      const t = threshold(k, bias)
      if (digit < t) break
      w *= BASE - t
    }
    bias = adapt(i - oldI, points.length + 1, oldI === 0)
    n += Math.floor(i / (points.length + 1))
    i %= points.length + 1
    if (n > 0x10ffff) throw invalid()
    points.splice(i++, 0, n)
  }
  return String.fromCodePoint(...points)
}

// Label separators allowed by IDNA: full stop, ideographic and fullwidth stops.
const DOTS = /[.。．｡]/

/** münchen.de → xn--mnchen-3ya.de. ASCII labels are only lowercased. */
export function domainToAscii(domain) {
  return domain
    .trim()
    .split(DOTS)
    .map((label) => {
      const clean = label.normalize('NFC').toLowerCase()
      return /^\p{ASCII}*$/u.test(clean) ? clean : `xn--${encodePunycode(clean)}`
    })
    .join('.')
}

/** xn--mnchen-3ya.de → münchen.de. */
export function domainToUnicode(domain) {
  return domain
    .trim()
    .split(DOTS)
    .map((label) =>
      /^xn--/i.test(label) ? decodePunycode(label.slice(4).toLowerCase()) : label.toLowerCase(),
    )
    .join('.')
}
