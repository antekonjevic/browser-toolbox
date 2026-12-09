import { describe, expect, it } from 'vitest'
import { MAX_SIZE, dataUri, examples, invalid, readFile } from './tool.js'

describe('data URI generator', () => {
  it.each(examples)('writes $output', ({ bytes, type, encoding, output }) => {
    expect(dataUri(bytes, type, encoding)).toBe(output)
  })

  it.each(invalid)('refuses the type "$type"', ({ bytes, type, encoding }) => {
    expect(() => dataUri(bytes, type, encoding)).toThrow(
      expect.objectContaining({ name: 'ToolError' }),
    )
  })

  it('writes text that reads back as the same text', () => {
    const text = 'naïve — 漢字 👍🏽 100% (yes) \'quoted\' "double" <tag> a+b&c=d#e'
    const uri = dataUri(new TextEncoder().encode(text), 'text/plain', 'text')
    expect(decodeURIComponent(uri.slice(uri.indexOf(',') + 1))).toBe(text)
  })

  it('reads a file, with the type its name gave it', async () => {
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    expect(await readFile(file)).toEqual({
      name: 'notes.txt',
      type: 'text/plain',
      bytes: new TextEncoder().encode('hello'),
    })
    const unknown = await readFile(new File([Uint8Array.from([1, 2])], 'data.xyz'))
    expect(unknown.type).toBe('application/octet-stream')
  })

  it('refuses a file that is too large', async () => {
    const large = { name: 'big.bin', type: '', size: MAX_SIZE + 1 }
    await expect(readFile(large)).rejects.toThrow('This file is 5 MB; the limit is 5 MB')
  })
})
