// PHP's serialize() format, to and from JSON-style values.
import { ToolError } from '#toolkit/tool-error.js'

const byteLength = (text) => new TextEncoder().encode(text).length

/** PHP turns array keys that are decimal integers into integer keys. */
const isIntegerKey = (key) => /^(0|-?[1-9]\d*)$/.test(key) && Number.isSafeInteger(Number(key))

function key(name) {
  return isIntegerKey(name) ? `i:${name};` : `s:${byteLength(name)}:"${name}";`
}

/** Serializes a JSON value the way PHP's serialize() writes the same array or scalar. */
export function phpSerialize(value) {
  if (value === null) return 'N;'
  if (typeof value === 'boolean') return `b:${value ? 1 : 0};`
  if (typeof value === 'number') {
    if (Number.isSafeInteger(value)) return `i:${value};`
    // PHP writes 1e25 as 1.0E+25.
    return `d:${String(value)
      .toUpperCase()
      .replace(/^(-?\d+)E/, '$1.0E')};`
  }
  if (typeof value === 'string') return `s:${byteLength(value)}:"${value}";`
  const entries = Array.isArray(value)
    ? value.map((item, i) => [String(i), item])
    : Object.entries(value)
  return `a:${entries.length}:{${entries.map(([k, v]) => key(k) + phpSerialize(v)).join('')}}`
}

/** Reads serialized PHP. Objects keep their class in "__class". */
export function phpUnserialize(text) {
  const bytes = new TextEncoder().encode(text.trim())
  const decoder = new TextDecoder()
  let pos = 0

  const fail = (what) => {
    throw new ToolError(`This is not valid serialized PHP: ${what} at byte ${pos + 1}.`)
  }
  const expect = (char) => {
    if (bytes[pos] !== char.charCodeAt(0)) fail(`expected “${char}”`)
    pos++
  }
  const until = (char) => {
    const end = bytes.indexOf(char.charCodeAt(0), pos)
    if (end < 0) fail(`missing “${char}”`)
    const part = decoder.decode(bytes.subarray(pos, end))
    pos = end + 1
    return part
  }
  const count = () => {
    const n = until(':')
    if (!/^\d+$/.test(n)) fail('expected a length')
    return Number(n)
  }
  const string = () => {
    const length = count()
    expect('"')
    if (pos + length > bytes.length) fail('a string runs past the end')
    const value = decoder.decode(bytes.subarray(pos, pos + length))
    pos += length
    expect('"')
    return value
  }
  // Private and protected property names carry "\0Class\0" or "\0*\0" in front.
  const propertyName = (name) => name.replace(/^\0[^\0]*\0/, '')

  function members(n, object) {
    expect('{')
    const pairs = []
    for (let i = 0; i < n; i++) pairs.push([value(), value()])
    expect('}')
    const isList = !object && pairs.every(([k], i) => k === i)
    if (isList) return pairs.map(([, v]) => v)
    const result = object ?? {}
    for (const [k, v] of pairs) result[object ? propertyName(String(k)) : String(k)] = v
    return result
  }

  function value() {
    if (pos >= bytes.length) fail('the text ends too early')
    const type = String.fromCharCode(bytes[pos])
    if (!'NbidsaOCErR'.includes(type)) fail(`unknown type “${type}”`)
    pos++
    if (type === 'N') {
      expect(';')
      return null
    }
    expect(':')
    switch (type) {
      case 'b': {
        const flag = until(';')
        if (flag !== '0' && flag !== '1') fail('expected 0 or 1')
        return flag === '1'
      }
      case 'i': {
        const n = until(';')
        if (!/^[+-]?\d+$/.test(n)) fail('expected a whole number')
        return Number.isSafeInteger(Number(n)) ? Number(n) : n
      }
      case 'd': {
        const n = until(';')
        if (n === 'INF' || n === '-INF' || n === 'NAN') return n
        if (Number.isNaN(Number(n)) || n === '') fail('expected a number')
        return Number(n)
      }
      case 's': {
        const s = string()
        expect(';')
        return s
      }
      case 'a':
        return members(count())
      case 'O': {
        const className = string()
        expect(':')
        return members(count(), { __class: className })
      }
      case 'C': {
        const className = string()
        expect(':')
        const length = count()
        expect('{')
        const data = decoder.decode(bytes.subarray(pos, pos + length))
        pos += length
        expect('}')
        return { __class: className, __data: data }
      }
      case 'E': {
        const name = string()
        expect(';')
        return { __enum: name }
      }
      default:
        // r and R: references to an earlier value, by number.
        return { __reference: Number(until(';')) }
    }
  }

  const result = value()
  if (pos !== bytes.length) fail('unexpected text after the value')
  return result
}
