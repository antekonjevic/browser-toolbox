import { Paper, Stack, Text } from '@mantine/core'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

function Result({ result }) {
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500} id="serp-preview-label">
        Preview
      </Text>
      <Paper
        withBorder
        p="md"
        role="group"
        aria-labelledby="serp-preview-label"
        data-output="preview"
      >
        {result ? (
          // The sizes and the width are those of a result on a desktop screen.
          <Stack gap={2} maw={600} ff="Arial, sans-serif">
            <Text size="sm" data-output="site">
              {result.site}
            </Text>
            <Text size="xs" c="dimmed" style={{ overflowWrap: 'anywhere' }} data-output="trail">
              {result.trail}
            </Text>
            <Text fz={20} lh={1.3} c="var(--mantine-color-anchor)" data-output="title">
              {result.title}
            </Text>
            <Text fz={14} lh={1.58} data-output="description">
              {result.description}
            </Text>
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            Enter a title and an address to see the search result.
          </Text>
        )}
      </Paper>
    </Stack>
  )
}

export default function SerpPreview() {
  return <StatsTool tool={tool}>{(result) => <Result result={result} />}</StatsTool>
}
