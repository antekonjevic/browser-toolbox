import { gzipSync, inflateRawSync, inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { compress, decompress } from './compression.js'
import { ToolError } from '#toolkit/tool-error.js'

const text = new TextEncoder().encode('Hello, Hello, Hello, compression! 👍'.repeat(10))

describe('compress and decompress', () => {
  it.each(['gzip', 'deflate', 'deflate-raw'])('round-trips %s', async (format) => {
    const packed = await compress(text, format)
    expect(packed.length).toBeLessThan(text.length)
    expect(await decompress(packed, format)).toEqual(text)
  })

  it('writes the standard formats, as Node’s zlib reads them', async () => {
    expect(new Uint8Array(inflateSync(await compress(text, 'deflate')))).toEqual(text)
    expect(new Uint8Array(inflateRawSync(await compress(text, 'deflate-raw')))).toEqual(text)
    expect(await decompress(new Uint8Array(gzipSync(text)), 'gzip')).toEqual(text)
  })

  it.each([
    ['gzip', 'gzip'],
    ['deflate', 'zlib'],
    ['deflate-raw', 'raw deflate'],
  ])('reports %s data that is broken', async (format, name) => {
    const packed = await compress(text, format)
    await expect(decompress(packed.subarray(0, 10), format)).rejects.toThrow(
      new ToolError(`This is not valid ${name} data, or it is incomplete.`),
    )
  })
})
