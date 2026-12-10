import { describe, expect, it } from 'vitest'
import { PAGE, hexDump, pageCount, pageOfOffset, readPage } from './tool.js'

const text = (value) => new TextEncoder().encode(value)

describe('hex viewer', () => {
  it('prints bytes the way hexdump -C does', () => {
    expect(hexDump(text('Hello, world! This is a hex dump.\n'))).toBe(
      [
        '00000000  48 65 6c 6c 6f 2c 20 77  6f 72 6c 64 21 20 54 68  |Hello, world! Th|',
        '00000010  69 73 20 69 73 20 61 20  68 65 78 20 64 75 6d 70  |is is a hex dump|',
        '00000020  2e 0a                                             |..|',
      ].join('\n'),
    )
    expect(hexDump(Uint8Array.from([0, 31, 32, 126, 127, 255, 0xc3, 0xa9, 65]), 0x1ff0)).toBe(
      '00001ff0  00 1f 20 7e 7f ff c3 a9  41                       |.. ~....A|',
    )
    expect(hexDump(new Uint8Array(0))).toBe('')
  })

  it('counts pages', () => {
    expect(pageCount(0)).toBe(1)
    expect(pageCount(1)).toBe(1)
    expect(pageCount(PAGE)).toBe(1)
    expect(pageCount(PAGE + 1)).toBe(2)
  })

  it('finds the page of an offset, decimal or hex', () => {
    expect(pageOfOffset('0', 10_000)).toBe(0)
    expect(pageOfOffset(' 4,096 ', 10_000)).toBe(1)
    expect(pageOfOffset('0x1FFF', 10_000)).toBe(1)
    expect(pageOfOffset('0x2000', 10_000)).toBe(2)
    expect(pageOfOffset('0', 0)).toBe(0)
  })

  it.each(['', 'end', '1f', '-1', '0x', '1.5'])('refuses the offset "%s"', (offset) => {
    expect(() => pageOfOffset(offset, 100)).toThrow('Write the offset as a number')
  })

  it('does not read a decimal comma as thousands', () => {
    expect(() => pageOfOffset('40,96', 10_000)).toThrow('A comma can only separate thousands')
  })

  it('refuses an offset past the end', () => {
    expect(() => pageOfOffset('10000', 10_000)).toThrow(
      'The file has 10,000 bytes, so its last offset is 9,999 (0x270f).',
    )
    expect(() => pageOfOffset('1', 0)).toThrow(
      'The file has 0 bytes, so its last offset is 0 (0x0).',
    )
  })

  it('reads one page of a file', async () => {
    const file = new File([new Uint8Array(PAGE), text('tail')], 'data.bin')
    expect(await readPage(file, 0)).toMatchObject({ range: 'Bytes 0 to 4,095 of 4,100' })
    expect(await readPage(file, 1)).toEqual({
      text: '00001000  74 61 69 6c                                       |tail|',
      range: 'Bytes 4,096 to 4,099 of 4,100',
    })
    expect(await readPage(new File([], 'empty'), 0)).toEqual({
      text: '',
      range: 'The file is empty.',
    })
  })
})
