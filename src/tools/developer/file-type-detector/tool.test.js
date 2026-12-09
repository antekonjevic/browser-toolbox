import { describe, expect, it } from 'vitest'
import { inspectBytes, inspectFile, outputs } from './tool.js'

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d])

describe('file type detector', () => {
  it('says what a file is, and whether its name fits', () => {
    expect(inspectBytes(PNG, 'photo.jpg', 2048)).toEqual({
      name: 'photo.jpg',
      type: 'PNG image',
      mime: 'image/png',
      extensions: '.png',
      size: '2 KB',
      start: '89 50 4E 47 0D 0A 1A 0A 00 00 00 0D',
      notes: ['The name says .jpg, but the bytes say “PNG image”, which usually ends in .png.'],
    })
    expect(inspectBytes(PNG, 'photo.png').notes).toEqual([
      'The name fits: .png is a usual extension for this type.',
    ])
    expect(inspectBytes(new TextEncoder().encode('hello'), 'README')).toMatchObject({
      type: 'Plain text',
      extensions: '.txt',
      notes: ['Text in ASCII.'],
    })
  })

  it('says so when it does not know', () => {
    const unknown = inspectBytes(Uint8Array.from([0x93, 0x12, 0xfe, 0x00, 0x01]), 'data.bin')
    expect(unknown).toMatchObject({ type: 'Unknown', mime: null, extensions: null })
    expect(unknown.notes[0]).toMatch(/match no format this tool knows/)
    expect(inspectBytes(new Uint8Array(0), 'empty.txt')).toMatchObject({
      type: 'Unknown',
      start: null,
      size: '0 bytes',
      notes: ['The file is empty, so there is nothing to judge it by.'],
    })
  })

  it('reads only the start of a file', async () => {
    const file = new File([PNG, new Uint8Array(100_000)], 'large.png')
    const inspected = await inspectFile(file)
    expect(inspected).toMatchObject({ type: 'PNG image', size: '97.7 KB' })
    for (const { id } of outputs) expect(inspected).toHaveProperty(id)
  })
})
