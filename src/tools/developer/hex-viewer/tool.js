import { checkCommas } from '#lib/math/check-commas.js'
import { formatNumber } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

// One page is 256 rows of 16 bytes.
export const PAGE = 4096
const WIDTH = 16

const hex = (value, length) => value.toString(16).padStart(length, '0')

/**
 * Bytes as `hexdump -C` prints them: the offset, 16 bytes in two groups of 8,
 * and the same bytes as characters, with a dot for all that is not printable
 * ASCII. `offset` is where the first byte sits in its file.
 */
export function hexDump(bytes, offset = 0) {
  const lines = []
  for (let at = 0; at < bytes.length; at += WIDTH) {
    const row = [...bytes.subarray(at, at + WIDTH)]
    const cells = row.map((byte) => hex(byte, 2))
    const halves = [cells.slice(0, 8).join(' '), cells.slice(8).join(' ')]
    const text = row.map((byte) => (byte >= 32 && byte < 127 ? String.fromCharCode(byte) : '.'))
    lines.push(
      `${hex(offset + at, 8)}  ${halves[0].padEnd(23)}  ${halves[1].padEnd(23)}  |${text.join('')}|`,
    )
  }
  return lines.join('\n')
}

/** The number of pages a file of this size has: an empty file has one, empty, page. */
export const pageCount = (size) => Math.max(1, Math.ceil(size / PAGE))

/**
 * The page that holds an offset typed by a person: decimal (4096), or hex
 * with 0x in front (0x1000).
 */
export function pageOfOffset(text, size) {
  checkCommas(text)
  const clean = text.trim().replace(/[,_\s]/g, '')
  if (!/^(0x[0-9a-f]+|\d+)$/i.test(clean)) {
    throw new ToolError('Write the offset as a number, such as 4096, or in hex as 0x1000.')
  }
  const offset = Number(clean)
  if (offset >= Math.max(size, 1)) {
    throw new ToolError(
      `The file has ${formatNumber(size)} bytes, so its last offset is ${formatNumber(Math.max(size - 1, 0))} (0x${hex(Math.max(size - 1, 0), 1)}).`,
    )
  }
  return Math.floor(offset / PAGE)
}

/** One page of a file: its dump, and which bytes it shows. */
export async function readPage(file, page) {
  const from = page * PAGE
  const bytes = new Uint8Array(await file.slice(from, from + PAGE).arrayBuffer())
  return {
    text: hexDump(bytes, from),
    range:
      file.size === 0
        ? 'The file is empty.'
        : `Bytes ${formatNumber(from)} to ${formatNumber(from + bytes.length - 1)} of ${formatNumber(file.size)}`,
  }
}
