import { Text } from '@mantine/core'

/**
 * The large digits of a clock or timer. Screen readers are told what it is
 * but not every change: a time that is read out each second helps nobody.
 */
export function TimeFace({ label, children }) {
  return (
    <Text
      role="timer"
      aria-label={label}
      aria-live="off"
      ta="center"
      fw={700}
      lh={1.1}
      ff="monospace"
      data-output="time"
      style={{ fontSize: 'clamp(2.5rem, 12vw, 6rem)', fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </Text>
  )
}
