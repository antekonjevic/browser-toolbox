import { Group, Text } from '@mantine/core'

// Light and dark squares behind a color, so that a see-through color shows as one.
const CHECKS = 'repeating-conic-gradient(#ced4da 0% 25%, #ffffff 0% 50%) 50% / 12px 12px'

/**
 * A row of colors to look at. `colors` is a list of CSS colors, or of
 * { color, label } when a color has more to say than its own code; with
 * `named`, the label is written under each color.
 */
export function Swatches({ colors, label = 'Colors', size = 32, named = false }) {
  if (colors.length === 0) return null
  return (
    <Group gap={named ? 'xs' : 6} role="group" aria-label={label} data-output="swatches">
      {colors.map((item, index) => {
        const { color, label: name = color } = typeof item === 'string' ? { color: item } : item
        return (
          // The same color may come twice, so the place is part of the key.
          <div key={`${index} ${color}`} style={{ textAlign: 'center' }}>
            <div
              role="img"
              aria-label={name}
              title={name}
              data-color={color}
              style={{
                width: named ? 'auto' : size,
                minWidth: size,
                height: size,
                borderRadius: 4,
                border: '1px solid var(--mantine-color-default-border)',
                background: `linear-gradient(${color}, ${color}), ${CHECKS}`,
              }}
            />
            {named && (
              <Text size="xs" ff="monospace" mt={2} aria-hidden="true">
                {name}
              </Text>
            )}
          </div>
        )
      })}
    </Group>
  )
}
