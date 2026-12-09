import { Paper, Stack, Text } from '@mantine/core'
import { useId } from 'react'

/**
 * A text with the parts a tool found marked in it. `parts` is
 * [{ text, mark?, soft? }]: `mark` says what a marked part is, and shows when
 * the pointer rests on it; a `soft` part is a sign the tool added, shown
 * fainter than the text. Without parts, the placeholder is shown.
 */
export function Highlights({ parts, label, placeholder }) {
  const id = useId()
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500} id={id}>
        {label}
      </Text>
      <Paper
        withBorder
        p="md"
        role="region"
        aria-labelledby={id}
        // A long text scrolls, so the block must be reachable by keyboard.
        tabIndex={0}
        mah={420}
        style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', overflowY: 'auto' }}
      >
        {parts ? (
          <Text component="div" data-output="highlights">
            {parts.map((part, i) =>
              part.mark ? (
                <mark key={i} title={part.mark}>
                  {part.text}
                </mark>
              ) : part.soft ? (
                <Text span c="dimmed" key={i}>
                  {part.text}
                </Text>
              ) : (
                part.text
              ),
            )}
          </Text>
        ) : (
          <Text size="sm" c="dimmed">
            {placeholder}
          </Text>
        )}
      </Paper>
    </Stack>
  )
}
