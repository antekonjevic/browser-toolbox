// Images as data URIs (RFC 2397), and the snippets that use them.
import { bytesToBase64 } from '#lib/binary/base64.js'
import { formatSize } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

// Past this, a data URI is too long to paste anywhere useful.
export const MAX_SIZE = 5 * 1024 * 1024

export const FORMAT_FIELD = {
  id: 'format',
  type: 'select',
  label: 'Output format',
  default: 'uri',
  data: [
    { value: 'uri', label: 'Data URI' },
    { value: 'base64', label: 'Base64 only' },
    { value: 'css', label: 'CSS background' },
    { value: 'html', label: 'HTML <img>' },
    { value: 'markdown', label: 'Markdown image' },
  ],
}

/** Reads an image file as a data URI. Other files, and very large ones, are refused. */
export async function imageToDataUri(file) {
  if (!file.type.startsWith('image/')) {
    const type = file.type ? ` (its type is ${file.type})` : ''
    throw new ToolError(
      `This file is not an image${type}. Choose a PNG, JPEG, GIF, WebP or SVG file.`,
    )
  }
  if (file.size > MAX_SIZE) {
    throw new ToolError(
      `This image is ${formatSize(file.size)}; the limit is ${formatSize(MAX_SIZE)}, because a data URI that long is impractical.`,
    )
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  return `data:${file.type};base64,${bytesToBase64(bytes)}`
}

// The file name without its extension, as a starting point for alt text.
const altText = (name) => name.replace(/\.[^.]*$/, '')
const escapeAttribute = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** The data URI in the chosen format. */
export function formatOutput(dataUri, format, name) {
  switch (format) {
    case 'base64':
      return dataUri.slice(dataUri.indexOf(',') + 1)
    case 'css':
      return `background-image: url("${dataUri}");`
    case 'html':
      return `<img src="${dataUri}" alt="${escapeAttribute(altText(name))}">`
    case 'markdown':
      return `![${altText(name).replace(/[[\]\\]/g, '\\$&')}](${dataUri})`
    default:
      return dataUri
  }
}
