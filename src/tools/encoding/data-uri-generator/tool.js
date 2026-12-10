// Files as data URIs (RFC 2397).
import { bytesToBase64 } from '#lib/binary/base64.js'
import { formatSize } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

// Past this, a data URI is too long to paste anywhere useful.
export const MAX_SIZE = 5 * 1024 * 1024

export const ENCODING_FIELD = {
  id: 'encoding',
  type: 'segmented',
  label: 'Written as',
  default: 'base64',
  data: [
    { value: 'base64', label: 'Base64' },
    { value: 'text', label: 'Percent-encoded text' },
  ],
}

/** The bytes of a file, and the type its name gave it. Very large files are refused. */
export async function readFile(file) {
  if (file.size > MAX_SIZE) {
    throw new ToolError(
      `This file is ${formatSize(file.size)}; the limit is ${formatSize(MAX_SIZE)}, because a data URI that long is impractical.`,
    )
  }
  return {
    name: file.name,
    type: file.type || 'application/octet-stream',
    bytes: new Uint8Array(await file.arrayBuffer()),
  }
}

/**
 * The data URI of some bytes. Base64 works for any file; as text, the bytes
 * must be UTF-8, and the result stays readable and is shorter for SVG, HTML
 * and other text.
 */
export function dataUri(bytes, type, encoding = 'base64') {
  const mime = type.trim().toLowerCase()
  if (
    !/^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*(\s*;\s*[a-z0-9-]+=[^;,\s]+)*$/.test(
      mime,
    )
  ) {
    throw new ToolError(
      'The MIME type has two parts with a slash between them, such as image/png or text/plain.',
    )
  }
  if (encoding === 'base64') return `data:${mime};base64,${bytesToBase64(bytes)}`
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new ToolError('This file is not text (its bytes are not UTF-8), so it needs Base64.')
  }
  // Without a charset, a data URI is read as US-ASCII.
  const charset = /;\s*charset=/.test(mime) ? '' : ';charset=utf-8'
  // encodeURIComponent leaves ' ( ) * ! alone; in CSS url() the first three need escaping.
  const encoded = encodeURIComponent(text).replace(
    /['()]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  )
  return `data:${mime}${charset},${encoded}`
}

const text = (value) => new TextEncoder().encode(value)

export const examples = [
  {
    bytes: text('Hello, world!'),
    type: 'text/plain',
    output: 'data:text/plain;base64,SGVsbG8sIHdvcmxkIQ==',
  },
  {
    bytes: text('Hello, world!'),
    type: 'text/plain',
    encoding: 'text',
    output: 'data:text/plain;charset=utf-8,Hello%2C%20world!',
  },
  {
    bytes: text('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h8v8z" fill=\'red\'/></svg>'),
    type: ' Image/SVG+XML ',
    encoding: 'text',
    output:
      'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M0%200h8v8z%22%20fill%3D%27red%27%2F%3E%3C%2Fsvg%3E',
  },
  {
    bytes: text('a(é)'),
    type: 'text/css; charset=UTF-8',
    encoding: 'text',
    output: 'data:text/css; charset=utf-8,a%28%C3%A9%29',
  },
  {
    bytes: Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0x00]),
    type: 'image/png',
    output: 'data:image/png;base64,iVBOR/8A',
  },
  {
    bytes: new Uint8Array(0),
    type: 'application/octet-stream',
    output: 'data:application/octet-stream;base64,',
  },
]

export const invalid = [
  { bytes: text('x'), type: 'png' },
  { bytes: text('x'), type: '' },
  { bytes: text('x'), type: 'image/png, text/plain' },
  { bytes: Uint8Array.from([0xff, 0xfe]), type: 'text/plain', encoding: 'text' },
]
