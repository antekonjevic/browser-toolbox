import { createTheme, darken } from '@mantine/core'

const systemSans =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji"'
const systemMono =
  'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'

// All design values live here.
export const theme = createTheme({
  primaryColor: 'teal',
  // Teal 9 is the only shade where white text passes WCAG AA (5.0:1).
  primaryShade: { light: 9, dark: 9 },
  fontFamily: systemSans,
  fontFamilyMonospace: systemMono,
  headings: { fontFamily: systemSans },
  defaultRadius: 'md',
  // Compact by default, so tools fit on a laptop screen.
  components: {
    Button: { defaultProps: { size: 'sm' } },
    TextInput: { defaultProps: { size: 'sm' } },
    Textarea: { defaultProps: { size: 'sm' } },
    Select: { defaultProps: { size: 'sm' } },
    NumberInput: { defaultProps: { size: 'sm' } },
    NativeSelect: { defaultProps: { size: 'sm' } },
    SegmentedControl: { defaultProps: { size: 'sm' } },
    Switch: { defaultProps: { size: 'sm' } },
  },
})

// A filled button under the pointer: Mantine would go one shade lighter
// (teal 8, 3.9:1 with white text), so it goes darker than teal 9 instead.
const filledHover = (mantineTheme) => {
  const color = darken(mantineTheme.colors.teal[9], 0.15)
  return {
    '--mantine-primary-color-filled-hover': color,
    '--mantine-color-teal-filled-hover': color,
  }
}

// Mantine's default "dimmed" and error text are too faint for WCAG AA on
// both backgrounds; these shades pass. (Its "light" button variant fails too,
// so the site doesn't use it.)
export const cssVariablesResolver = (mantineTheme) => ({
  variables: {},
  light: {
    '--mantine-color-dimmed': mantineTheme.colors.gray[7],
    '--mantine-color-error': mantineTheme.colors.red[9],
    ...filledHover(mantineTheme),
  },
  dark: {
    '--mantine-color-dimmed': mantineTheme.colors.dark[1],
    '--mantine-color-error': mantineTheme.colors.red[4],
    ...filledHover(mantineTheme),
  },
})
