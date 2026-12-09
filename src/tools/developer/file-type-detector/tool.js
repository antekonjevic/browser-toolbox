import { formatBytes } from '#lib/binary/bytes.js'
import { detectFileType, nameVerdict } from '#lib/binary/file-types.js'
import { formatSize } from '#toolkit/format.js'

// The start of a file says what it is; of a ZIP file, the first names inside.
const SAMPLE = 65536

export const outputs = [
  { id: 'type', label: 'Type', wide: true },
  { id: 'mime', label: 'MIME type', wide: true },
  { id: 'extensions', label: 'Usual extensions' },
  { id: 'size', label: 'Size' },
  { id: 'start', label: 'First bytes', wide: true },
]

/** What the first bytes of a file say about it, ready to show. */
export function inspectBytes(bytes, name, size = bytes.length) {
  const detected = detectFileType(bytes)
  const notes = [nameVerdict(name, detected), detected?.note].filter(Boolean)
  if (size === 0) notes.push('The file is empty, so there is nothing to judge it by.')
  else if (!detected) {
    notes.push(
      'These bytes match no format this tool knows. The file may be encrypted, compressed without a header, or in a rare or private format.',
    )
  }
  return {
    name,
    type: detected?.name ?? 'Unknown',
    mime: detected?.mime ?? null,
    extensions: detected
      ? detected.extensions.map((extension) => `.${extension}`).join(', ')
      : null,
    size: formatSize(size),
    start: size === 0 ? null : formatBytes(bytes.subarray(0, 16), 16, { uppercase: true }),
    notes,
  }
}

export async function inspectFile(file) {
  const bytes = new Uint8Array(await file.slice(0, SAMPLE).arrayBuffer())
  return inspectBytes(bytes, file.name, file.size)
}
