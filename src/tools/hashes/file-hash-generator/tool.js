// The hashes of a file, read a piece at a time.
import { toHex } from '#lib/crypto/hash.js'
import { STREAM_HASHES } from '#lib/crypto/stream-hash.js'
import { ToolError } from '#toolkit/tool-error.js'

export const HASHES_FIELD = {
  id: 'hashes',
  type: 'chips',
  label: 'Hashes',
  data: STREAM_HASHES.map(({ id, name }) => ({ value: id, label: name })),
  default: ['md5', 'sha1', 'sha256'],
}

// A piece is small enough to keep the page awake between two of them.
const PIECE = 2 * 1024 * 1024
const breath = () => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * The chosen hashes of a File, as `[{ id, name, hex }]` in the order of the
 * list above. The file is read `piece` bytes at a time, so its size does not
 * matter. `onProgress(bytes)` is told how far the reading is; when `alive()`
 * turns false the work stops and the result is null.
 */
export async function hashFile(file, ids, { onProgress, alive, piece = PIECE } = {}) {
  const chosen = STREAM_HASHES.filter(({ id }) => ids.includes(id))
  if (chosen.length === 0) throw new ToolError('Choose at least one hash.')
  const hashers = chosen.map(({ start }) => start())
  for (let at = 0; at < file.size; at += piece) {
    let bytes
    try {
      bytes = new Uint8Array(await file.slice(at, at + piece).arrayBuffer())
    } catch {
      throw new ToolError(
        'The file could not be read. It may have been moved, changed or deleted since you chose it.',
      )
    }
    if (alive && !alive()) return null
    for (const hasher of hashers) hasher.update(bytes)
    onProgress?.(Math.min(at + piece, file.size))
    await breath()
  }
  return chosen.map(({ id, name }, index) => ({ id, name, hex: toHex(hashers[index].digest()) }))
}

// How many hex digits each hash has.
const LENGTHS = { 8: 'CRC-32', 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256', 128: 'SHA-512' }
const PREFIX = /^(?:md5|sha-?1|sha-?256|sha-?512|crc-?32)\s*[:=(]?\s*/

/**
 * Compares the hash someone expects with the hashes of the file:
 * `{ match, text }`, or null when nothing was pasted. The expected hash may
 * be in capitals, have colons or spaces between its bytes, a name in front
 * ("SHA256: …") or a file name after it, as sha256sum prints it.
 */
export function compareHash(expected, results) {
  const text = expected.trim().toLowerCase().replace(PREFIX, '')
  if (text === '') return null
  // "ab cd ef" and "ab:cd:ef" are one hash; "abcdef  file.iso" is a hash and a name.
  const spaced = /^[0-9a-f]{2}(?:[\s:][0-9a-f]{2})+$/.test(text)
  const hash = spaced ? text.replace(/[\s:]/g, '') : text.split(/\s+/)[0]
  if (!/^[0-9a-f]+$/.test(hash)) {
    return {
      match: false,
      text: 'This is not a hash in hexadecimal (the digits 0 to 9 and a to f).',
    }
  }
  const same = results.find(({ hex }) => hex === hash)
  if (same) return { match: true, text: `Match: this is the ${same.name} hash of the file.` }
  const kind = LENGTHS[hash.length]
  if (results.some(({ name }) => name === kind)) {
    return { match: false, text: `No match: the ${kind} hash of the file is a different one.` }
  }
  return {
    match: false,
    text: kind
      ? `Not compared: this has the length of a ${kind} hash. Choose ${kind} above to compare it.`
      : `No match: this has ${hash.length} hex digits, which is the length of none of these hashes.`,
  }
}
