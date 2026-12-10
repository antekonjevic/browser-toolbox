import { describe, expect, it } from 'vitest'
import { valuesText } from './css.js'
import { mixer } from './mixer.js'

describe('mixer', () => {
  const values = { color: '#1c7ed6', steps: 4, format: 'hex', variables: false }

  it('makes the shades of a color, named by their share of black', () => {
    const { outputLabel, build, fields } = mixer('shade')
    expect(outputLabel).toBe('Shades')
    expect(fields.find((field) => field.id === 'steps').description).toBe(
      'From the color itself toward black, in even steps.',
    )
    expect(build(values)).toEqual({
      colors: [
        { color: '#1c7ed6', label: '0%' },
        { color: '#155fa1', label: '25%' },
        { color: '#0e3f6b', label: '50%' },
        { color: '#072036', label: '75%' },
      ],
      text: '#1c7ed6\n#155fa1\n#0e3f6b\n#072036',
    })
  })

  it('makes the tints of a color, in any notation and as variables', () => {
    const { outputLabel, build, fields } = mixer('tint')
    expect(outputLabel).toBe('Tints')
    expect(fields.find((field) => field.id === 'steps').description).toContain('toward white')
    expect(build({ ...values, steps: 3, format: 'rgb', variables: true })).toEqual({
      colors: [
        { color: '#1c7ed6', label: '0%' },
        { color: '#68a9e4', label: '33%' },
        { color: '#b3d4f1', label: '67%' },
      ],
      text: ':root {\n  --tint-0: rgb(28, 126, 214);\n  --tint-33: rgb(104, 169, 228);\n  --tint-67: rgb(179, 212, 241);\n}',
    })
  })

  it('refuses what is not a color', () => {
    expect(() => mixer('shade').build({ ...values, color: 'navy' })).toThrow(/must be a color/)
  })
})

describe('valuesText', () => {
  it('writes values alone or as variables', () => {
    const pairs = [
      ['a', '1px'],
      ['b', '2px'],
    ]
    expect(valuesText(pairs, false)).toBe('1px\n2px')
    expect(valuesText(pairs, true)).toBe(':root {\n  --a: 1px;\n  --b: 2px;\n}')
  })
})
