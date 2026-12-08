// Recognizes common encodings and decodes them, layer by layer: Base64 of
// URL-encoded text, gzip inside Base64, and so on.
import { base64ToBytes } from './base64.js'
import { decodeBase32 } from './basen.js'
import { parseBytes } from './bytes.js'
import { decompress } from './compression.js'
import { decodeEntities } from '#lib/text/html-entities.js'
import { fromMorse } from '#lib/text/morse.js'
import { decodeQuotedPrintable } from '#lib/text/quoted-printable.js'
import { ToolError } from '#toolkit/tool-error.js'
import { unescapeUnicode } from '#lib/text/unicode-escape.js'

/** Readable text: valid UTF-8 without control characters other than line breaks and tabs. */
function readable(bytes) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return text !== '' && !/[\p{Cc}]/u.test(text.replace(/[\n\r\t]/g, '')) ? text : null
  } catch {
    return null
  }
}

/** Bytes that are text, or gzip or zlib data holding text. */
async function bytesToText(bytes, name) {
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const text = readable(await decompress(bytes, 'gzip'))
    return text && { name: `${name} → gzip`, text }
  }
  if (bytes[0] === 0x78 && [0x01, 0x5e, 0x9c, 0xda].includes(bytes[1])) {
    const text = readable(await decompress(bytes, 'deflate'))
    return text && { name: `${name} → zlib`, text }
  }
  const text = readable(bytes)
  return text && { name, text }
}

// Tried in this order; the first that gives readable text wins. Narrow
// formats come before broad ones, because "01000001" is also valid hex.
const DECODERS = [
  {
    name: 'Binary',
    test: (t) => /^[01\s]+$/.test(t) && t.replace(/\s/g, '').length % 8 === 0,
    decode: (t) => bytesToText(parseBytes(t, 2), 'Binary'),
  },
  {
    name: 'Hex',
    test: (t) => /^(0x)?[\da-f]{2}([\s:,]?(0x)?[\da-f]{2})*$/i.test(t),
    decode: (t) => bytesToText(parseBytes(t.replace(/[:,]/g, ' '), 16), 'Hex'),
  },
  {
    name: 'Morse code',
    test: (t) => /^[.\-·−\s/|]+$/.test(t) && /[.·]/.test(t),
    decode: (t) => ({ name: 'Morse code', text: fromMorse(t) }),
  },
  {
    name: 'URL encoding',
    test: (t) => /%[\da-f]{2}/i.test(t),
    decode: (t) => ({ name: 'URL encoding', text: decodeURIComponent(t.replaceAll('+', ' ')) }),
  },
  {
    name: 'HTML entities',
    test: (t) => /&(#\d+|#x[\da-f]+|[a-z]+\d*);/i.test(t),
    decode: (t) => ({ name: 'HTML entities', text: decodeEntities(t) }),
  },
  {
    name: 'Unicode escapes',
    test: (t) => /\\u\{?[\da-f]{4}|\\U[\da-f]{8}|\\x[\da-f]{2}/i.test(t),
    decode: (t) => ({ name: 'Unicode escapes', text: unescapeUnicode(t) }),
  },
  {
    name: 'Quoted-printable',
    test: (t) => /=[\dA-F]{2}/.test(t) && /^[\x20-\x7e\r\n\t]*$/.test(t),
    decode: (t) => ({ name: 'Quoted-printable', text: decodeQuotedPrintable(t) }),
  },
  {
    name: 'Base32',
    test: (t) => /^[A-Z2-7]+=*$/.test(t.replace(/\s/g, '')) && t.replace(/\s/g, '').length >= 8,
    decode: (t) => bytesToText(decodeBase32(t), 'Base32'),
  },
  {
    name: 'Base64',
    test: (t) => /^[\w+/-]+={0,2}$/.test(t.replace(/\s/g, '')) && t.replace(/\s/g, '').length >= 4,
    decode: (t) => bytesToText(base64ToBytes(t), 'Base64'),
  },
]

const MAX_LAYERS = 8

/** Decodes as many layers as it recognizes. Returns { steps, text }. */
export async function autoDecode(input) {
  let text = input.trim()
  const steps = []
  for (let layer = 0; layer < MAX_LAYERS; layer++) {
    let found = null
    for (const decoder of DECODERS) {
      if (!decoder.test(text)) continue
      try {
        found = await decoder.decode(text)
      } catch {
        found = null
      }
      if (found && found.text !== text) break
      found = null
    }
    if (!found) break
    steps.push(found.name)
    text = found.text.trim()
  }
  if (steps.length === 0) {
    throw new ToolError(
      'No encoding was recognized. This tool knows Base64, Base32, hex, binary, URL encoding, HTML entities, Unicode escapes, quoted-printable, Morse code, gzip and zlib.',
    )
  }
  return { steps, text }
}
