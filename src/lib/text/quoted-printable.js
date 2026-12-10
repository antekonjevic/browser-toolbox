// Quoted-printable (RFC 2045, section 6.7), for text as UTF-8.
import { decodeUtf8, utf8 } from '#lib/binary/bytes.js'

const MAX_LINE = 76
const hex = (byte) => `=${byte.toString(16).toUpperCase().padStart(2, '0')}`

function encodeLine(line) {
  const bytes = utf8(line)
  const tokens = Array.from(bytes, (byte, i) => {
    const last = i === bytes.length - 1
    // Printable ASCII stays, except "="; a space or tab may not end a line.
    const plain =
      (byte >= 33 && byte <= 126 && byte !== 61) || ((byte === 32 || byte === 9) && !last)
    return plain ? String.fromCharCode(byte) : hex(byte)
  })
  // Soft line breaks ("=" at the end) keep each line within 76 characters.
  const lines = ['']
  for (const token of tokens) {
    if (lines.at(-1).length + token.length > MAX_LINE - 1) lines.push('')
    lines[lines.length - 1] += token
  }
  // The last line needs no "=", so it may use the full 76 characters.
  if (lines.length > 1 && lines.at(-2).length + lines.at(-1).length <= MAX_LINE) {
    lines.splice(-2, 2, lines.at(-2) + lines.at(-1))
  }
  return lines.join('=\n')
}

/** Line breaks in the text stay line breaks (written as \n). */
export const encodeQuotedPrintable = (text) => text.split(/\r?\n/).map(encodeLine).join('\n')

/** Reads =XX bytes and soft line breaks. A stray "=" is kept, as RFC 2045 suggests. */
export function decodeQuotedPrintable(text) {
  // Spaces and tabs at the end of a line were added on the way. Each run is
  // looked at once: a pattern that asks for the line end would try every
  // start of a long run again.
  const kept = text.replace(/[ \t]+/g, (run, at) => {
    const after = text.slice(at + run.length, at + run.length + 2)
    return after === '' || after.startsWith('\n') || after === '\r\n' ? '' : run
  })
  const joined = kept.replace(/=\r?\n/g, '')
  const bytes = []
  for (let i = 0; i < joined.length; i++) {
    const pair = joined.slice(i + 1, i + 3)
    if (joined[i] === '=' && /^[\da-f]{2}$/i.test(pair)) {
      bytes.push(parseInt(pair, 16))
      i += 2
    } else {
      bytes.push(...utf8(joined[i]))
    }
  }
  return decodeUtf8(Uint8Array.from(bytes))
}
