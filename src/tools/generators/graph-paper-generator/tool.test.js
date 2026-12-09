import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { build, fields } from './tool.js'

const sheet = (values) => build({ ...defaultValues(fields), ...values })

describe('graph paper generator', () => {
  it('fills the page inside the margins', () => {
    // A4 is 210 by 297: 190 by 276 inside margins of 10, with a millimetre to spare.
    const { svg } = sheet({})
    expect(svg).toContain('viewBox="0 0 190 276" width="190mm" height="276mm"')
    // 38 squares across and 55 down, with half a millimetre left over above and below.
    expect(svg.match(/V275\.5/g)).toHaveLength(39)
    expect(svg.match(/H190/g)).toHaveLength(56)
    expect(svg).toContain('stroke="#8c9aa6" stroke-width="0.15"')
    expect(svg).not.toContain('stroke-width="0.35"')
  })

  it('turns the page for landscape', () => {
    expect(sheet({ orientation: 'landscape' }).svg).toContain('viewBox="0 0 277 189"')
    expect(sheet({ paper: 'letter', margin: 0 }).svg).toContain('viewBox="0 0 215.9 278.4"')
  })

  it('draws heavier lines on squares only', () => {
    expect(sheet({ heavyEvery: 5 }).svg).toContain('stroke-width="0.35"')
    expect(sheet({ pattern: 'lines', heavyEvery: 5 }).svg).not.toContain('stroke-width="0.35"')
  })
})
