import { DEFAULT_THEME, mergeMantineTheme } from '@mantine/core'
import { describe, expect, it } from 'vitest'
import { cssVariablesResolver, theme } from './theme.js'

/** The contrast ratio of two colors written as #rrggbb (WCAG 2). */
function contrast(first, second) {
  const luminance = (color) => {
    const [red, green, blue] = [1, 3, 5].map((at) => {
      const part = parseInt(color.slice(at, at + 2), 16) / 255
      return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

/** A color as #rrggbb, whether it is written that way or as rgb(…) or rgba(…). */
function hex(color) {
  if (color.startsWith('#')) return color
  const parts = color.match(/[\d.]+/g).slice(0, 3)
  return `#${parts.map((part) => Math.round(Number(part)).toString(16).padStart(2, '0')).join('')}`
}

describe('theme', () => {
  const merged = mergeMantineTheme(DEFAULT_THEME, theme)
  const variables = cssVariablesResolver(merged)

  it('uses the one teal on which white text can be read', () => {
    expect(theme.primaryColor).toBe('teal')
    expect(contrast(merged.colors.teal[9], '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })

  it('makes a filled button darker under the pointer, in both themes', () => {
    for (const scheme of ['light', 'dark']) {
      const hover = variables[scheme]['--mantine-primary-color-filled-hover']
      expect(variables[scheme]['--mantine-color-teal-filled-hover']).toBe(hover)
      expect(contrast(hex(hover), '#ffffff')).toBeGreaterThan(
        contrast(merged.colors.teal[9], '#ffffff'),
      )
    }
  })

  it('gives faint and error text shades that can be read on each background', () => {
    const white = '#ffffff'
    const dark = merged.colors.dark[7]
    expect(contrast(variables.light['--mantine-color-dimmed'], white)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(variables.light['--mantine-color-error'], white)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(variables.dark['--mantine-color-dimmed'], dark)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(variables.dark['--mantine-color-error'], dark)).toBeGreaterThanOrEqual(4.5)
    expect(variables.variables).toEqual({})
  })
})
