import { Group, Paper, Stack, Text } from '@mantine/core'
import { CopyFormatted, CopyResult } from './parts.jsx'

/**
 * A short result with formatting that matters (a citation's italic titles):
 * shown as it should look, with buttons that copy it with and without the
 * formatting. `result` is { runs: [{ text, italic? }], text, html }.
 */
export function RichOutput({ result, label, placeholder }) {
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500} id="rich-output-label">
        {label}
      </Text>
      <Paper
        withBorder
        p="md"
        role="region"
        aria-labelledby="rich-output-label"
        aria-live="polite"
        style={{ overflowWrap: 'anywhere' }}
      >
        {result ? (
          <Text data-output="formatted">
            {result.runs.map((run, i) => (run.italic ? <i key={i}>{run.text}</i> : run.text))}
          </Text>
        ) : (
          <Text size="sm" c="dimmed">
            {placeholder}
          </Text>
        )}
      </Paper>
      <Group gap="xs">
        <CopyFormatted html={result?.html ?? ''} text={result?.text ?? ''} />
        <CopyResult value={result?.text ?? ''} name="as plain text" />
      </Group>
    </Stack>
  )
}
