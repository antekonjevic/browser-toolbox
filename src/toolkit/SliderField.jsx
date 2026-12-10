import { Group, Slider, Text } from '@mantine/core'

/**
 * A slider with its label above it and its value in words (`text`) next to
 * the label. Screen readers hear the label and those words; the keys of the
 * slider are the arrows, Page Up and Down, Home and End. With `hideLabel` the
 * label is for screen readers only (a slider under the field it belongs to);
 * `wide` lets it take the full width.
 */
export function SliderField({
  label,
  text,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  hideLabel = false,
  wide = false,
}) {
  return (
    <div style={{ width: '100%', maxWidth: wide ? undefined : 420 }}>
      {!hideLabel && (
        <Group justify="space-between" gap="xs" mb={6} wrap="nowrap">
          <Text component="div" size="sm" fw={500}>
            {label}
          </Text>
          <Text component="div" size="sm" c="dimmed" aria-hidden data-slider-text>
            {text}
          </Text>
        </Group>
      )}
      <Slider
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        // The value is shown in words; no bubble over the thumb as well.
        label={null}
        thumbLabel={label}
        thumbValueText={text}
        // Large enough for a finger.
        thumbSize={24}
      />
    </div>
  )
}
