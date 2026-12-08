import { describe, expect, it } from 'vitest'
import { autoDecode } from './auto-decode.js'
import { bytesToBase64, encodeText } from './base64.js'
import { compress } from './compression.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('autoDecode', () => {
  it.each([
    ['SGVsbG8sIHdvcmxkIQ==', ['Base64'], 'Hello, world!'],
    ['SGVsbG8sIHdvcmxkIQ', ['Base64'], 'Hello, world!'],
    ['JBSWY3DPEBLW64TMMQQQ====', ['Base32'], 'Hello World!'],
    ['48 65 6c 6c 6f', ['Hex'], 'Hello'],
    ['0x48,0x69', ['Hex'], 'Hi'],
    ['01001000 01101001', ['Binary'], 'Hi'],
    ['caf%C3%A9+au+lait', ['URL encoding'], 'café au lait'],
    ['Fish &amp; chips &eacute;', ['HTML entities'], 'Fish & chips é'],
    ['caf\\u00e9', ['Unicode escapes'], 'café'],
    ['Caf=C3=A9', ['Quoted-printable'], 'Café'],
    ['... --- ...', ['Morse code'], 'SOS'],
  ])('decodes %j', async (input, steps, text) => {
    expect(await autoDecode(input)).toEqual({ steps, text })
  })

  it('decodes several layers', async () => {
    const layered = encodeText(encodeText(encodeURIComponent('a=1&b=é')))
    expect(await autoDecode(layered)).toEqual({
      steps: ['Base64', 'Base64', 'URL encoding'],
      text: 'a=1&b=é',
    })
  })

  it('opens gzip and zlib inside Base64', async () => {
    const text = 'Compressed text, compressed text, compressed text.'
    for (const [format, name] of [
      ['gzip', 'gzip'],
      ['deflate', 'zlib'],
    ]) {
      const packed = bytesToBase64(await compress(new TextEncoder().encode(text), format))
      expect(await autoDecode(packed)).toEqual({ steps: [`Base64 → ${name}`], text })
    }
  })

  it('does not take ordinary words for Base64', async () => {
    await expect(autoDecode('test')).rejects.toThrow(ToolError)
    // Valid UTF-8, but control characters (Base64 of 00 01 02): not text.
    await expect(autoDecode('AAEC')).rejects.toThrow(ToolError)
    await expect(autoDecode('Hello there')).rejects.toThrow(/No encoding was recognized/)
  })

  it('skips decoders that fail or give binary data', async () => {
    // Valid hex, but the bytes are not text; then nothing else fits.
    await expect(autoDecode('ff fe')).rejects.toThrow(ToolError)
    // Looks like URL encoding, but %E9 alone is not UTF-8.
    await expect(autoDecode('%E9')).rejects.toThrow(ToolError)
    // gzip and zlib headers whose content is binary.
    const binary = bytesToBase64(await compress(Uint8Array.from([0, 1, 2, 255]), 'gzip'))
    await expect(autoDecode(binary)).rejects.toThrow(ToolError)
    const zlibBinary = bytesToBase64(await compress(Uint8Array.from([0, 1, 2, 255]), 'deflate'))
    await expect(autoDecode(zlibBinary)).rejects.toThrow(ToolError)
  })
})
