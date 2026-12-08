// Encoding and decoding HTML character references.
import { ENTITIES } from './html-entity-names.js'

const SPECIAL = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/**
 * Escapes the five characters that matter in HTML. With `nonAscii`, every
 * character beyond ASCII also becomes a numeric reference such as &#xe9;.
 */
export function encodeEntities(text, { nonAscii = false } = {}) {
  const pattern = nonAscii ? /[&<>"']|\P{ASCII}/gu : /[&<>"']/g
  return text.replace(pattern, (char) => SPECIAL[char] ?? `&#x${char.codePointAt(0).toString(16)};`)
}

// What browsers show for a numeric reference that isn't a valid character.
const REPLACEMENT = '�'

/** Decodes named (&eacute;), decimal (&#233;) and hex (&#xe9;) references. Unknown names stay. */
export function decodeEntities(text) {
  return text.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z][a-z\d]*));/gi, (match, dec, hex, name) => {
    if (name) return ENTITIES.get(name) ?? match
    const code = dec ? Number(dec) : parseInt(hex, 16)
    const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
    return valid ? String.fromCodePoint(code) : REPLACEMENT
  })
}
