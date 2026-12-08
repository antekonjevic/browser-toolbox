// Compression with the browser's own CompressionStream: "gzip", "deflate"
// (zlib format, RFC 1950) and "deflate-raw" (RFC 1951).
import { ToolError } from '#toolkit/tool-error.js'

const NAMES = { gzip: 'gzip', deflate: 'zlib', 'deflate-raw': 'raw deflate' }

const pipe = async (bytes, transform) =>
  new Uint8Array(
    await new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer(),
  )

export const compress = (bytes, format) => pipe(bytes, new CompressionStream(format))

export async function decompress(bytes, format) {
  try {
    return await pipe(bytes, new DecompressionStream(format))
  } catch {
    throw new ToolError(`This is not valid ${NAMES[format]} data, or it is incomplete.`)
  }
}
