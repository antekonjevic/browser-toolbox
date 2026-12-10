import { describe, expect, it } from 'vitest'
import { blockTitle, blocksText, readBlocks, SAMPLE } from './tool.js'

describe('asn1-parser', () => {
  it('reads the sample certificate', () => {
    const [block] = readBlocks(SAMPLE)
    expect(blockTitle(block)).toBe('CERTIFICATE, PEM, 522 bytes')
    expect(block.nodes).toHaveLength(1)
    expect(blocksText([block])).toMatch(/^CERTIFICATE, PEM, 522 bytes\nSEQUENCE \(3 elements\)\n/)
  })

  it('titles blocks without a label, and joins several blocks', () => {
    const blocks = readBlocks('05 00')
    expect(blockTitle({ ...blocks[0], bytes: new Uint8Array(1) })).toBe('hex, 1 byte')
    expect(blocksText([...blocks, ...blocks])).toBe('hex, 2 bytes\nNULL\n\nhex, 2 bytes\nNULL')
  })
})
