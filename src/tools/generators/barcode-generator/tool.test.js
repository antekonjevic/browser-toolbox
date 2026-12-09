import { describe, expect, it } from 'vitest'
import { build } from './tool.js'

describe('barcode generator', () => {
  it('draws Code 128 with the text under the bars', () => {
    const { svg, text } = build({ text: 'Abc-1', type: 'code128', showText: true })
    expect(text).toBe('Abc-1')
    // Start, five characters and the check at 11 modules, a stop of 13, 10 of quiet zone on each side.
    expect(svg).toContain('viewBox="0 0 110 76"')
    expect(svg).toContain('>Abc-1</text>')
  })

  it('draws Code 39 in capitals, as a scanner reads it', () => {
    const { svg, text } = build({ text: 'Abc-1', type: 'code39', showText: true })
    expect(text).toBe('ABC-1')
    expect(svg).toContain('>ABC-1</text>')
    expect(build({ text: 'Abc-1', type: 'code39', showText: false }).svg).not.toContain('<text')
  })
})
