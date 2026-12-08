import { Center, SegmentedControl, VisuallyHidden, useMantineColorScheme } from '@mantine/core'
import { IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-react'

const option = (value, label, Icon) => ({
  value,
  label: (
    <Center>
      <Icon size={16} stroke={1.5} aria-hidden />
      <VisuallyHidden>{label}</VisuallyHidden>
    </Center>
  ),
})

const OPTIONS = [
  option('light', 'Light theme', IconSun),
  option('dark', 'Dark theme', IconMoon),
  option('auto', 'System theme', IconDeviceDesktop),
]

/** Light, dark or system theme. The choice is the only thing the site stores. */
export function ThemeSwitcher() {
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  return (
    <SegmentedControl
      size="xs"
      aria-label="Color theme"
      value={colorScheme}
      onChange={setColorScheme}
      data={OPTIONS}
    />
  )
}
