// Subresource Integrity (SRI): the hash a browser checks a script or a style
// sheet against before it uses it.
import { bytesToBase64 } from '#lib/binary/base64.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { formatSize } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

// Far more than any script or style sheet; past this the page would only stall.
export const MAX_SIZE = 20 * 1024 * 1024

const ALGORITHMS = { sha256: 'SHA-256', sha384: 'SHA-384', sha512: 'SHA-512' }

export const ALGORITHM_FIELD = {
  id: 'algorithm',
  type: 'segmented',
  label: 'Hash',
  default: 'sha384',
  data: [
    { value: 'sha256', label: 'SHA-256' },
    { value: 'sha384', label: 'SHA-384' },
    { value: 'sha512', label: 'SHA-512' },
  ],
}

export const KIND_FIELD = {
  id: 'kind',
  type: 'segmented',
  label: 'Tag for a',
  default: 'script',
  data: [
    { value: 'script', label: 'Script' },
    { value: 'style', label: 'Style sheet' },
  ],
}

/** The integrity value of some bytes under each hash, such as { sha384: 'sha384-…' }. */
export async function integrityValues(bytes) {
  const entries = await Promise.all(
    Object.entries(ALGORITHMS).map(async ([id, name]) => {
      const digest = new Uint8Array(await crypto.subtle.digest(name, bytes))
      return [id, `${id}-${bytesToBase64(digest)}`]
    }),
  )
  return Object.fromEntries(entries)
}

/** The same for a pasted text, hashed as UTF-8. */
export const textIntegrity = (text) => integrityValues(new TextEncoder().encode(text))

/** A file's name, size and integrity values. Very large files are refused. */
export async function readFile(file) {
  if (file.size > MAX_SIZE) {
    throw new ToolError(
      `This file is ${formatSize(file.size)}; the limit is ${formatSize(MAX_SIZE)}.`,
    )
  }
  return {
    name: file.name,
    size: file.size,
    values: await integrityValues(new Uint8Array(await file.arrayBuffer())),
  }
}

/** Which tag a file of this name goes in. */
export const kindOf = (name) => (/\.css$/i.test(name) ? 'style' : 'script')

/**
 * The tag that loads the file and has the browser check it. Without an
 * address, the name of the file stands in for it.
 */
export function tag({ integrity, url = '', kind = 'script', name = '' }) {
  const address = escapeHtml(url.trim() || name || (kind === 'style' ? 'style.css' : 'script.js'))
  // Without crossorigin, a file from another site is loaded but cannot be checked, and is refused.
  const check = `integrity="${integrity}" crossorigin="anonymous"`
  return kind === 'style'
    ? `<link rel="stylesheet" href="${address}" ${check}>`
    : `<script src="${address}" ${check}></script>`
}

export const examples = [
  {
    text: "alert('Hello, world.');",
    values: {
      sha256: 'sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng=',
      sha384: 'sha384-H8BRh8j48O9oYatfu5AZzq6A9RINhZO5H16dQZngK7T62em8MUt1FLm52t+eX6xO',
      sha512:
        'sha512-Q2bFTOhEALkN8hOms2FKTDLy7eugP2zFZ1T8LCvX42Fp3WoNr3bjZSAHeOsHrbV1Fu9/A0EzCinRE7Af1ofPrw==',
    },
  },
  {
    text: 'body{margin:0}\n',
    values: {
      sha384: 'sha384-IBXuE+SKr6nOANxq1LIznMbjQUHDJ3PY6mUpF3ZQCTz1+rK8Fip9GAGqRq59yH3C',
    },
  },
  { text: '', values: { sha256: 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=' } },
]
