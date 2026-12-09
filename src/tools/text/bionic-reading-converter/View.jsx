import { Group, Paper, Stack, Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyFormatted, OutputBox } from '#toolkit/parts.jsx'
import * as tool from './tool.js'

function Result({ result }) {
  return (
    <>
      <Stack gap="xs">
        <Text size="sm" fw={500} id="bionic-preview-label">
          Preview
        </Text>
        <Paper
          withBorder
          p="md"
          role="region"
          aria-labelledby="bionic-preview-label"
          // A long text scrolls, so the block must be reachable by keyboard.
          tabIndex={0}
          mah={420}
          style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', overflowY: 'auto' }}
        >
          {result ? (
            <Text component="div" data-output="preview">
              {result.runs.map((run, i) => (run.bold ? <b key={i}>{run.text}</b> : run.text))}
            </Text>
          ) : (
            <Text size="sm" c="dimmed">
              The text appears here with the start of every word in bold.
            </Text>
          )}
        </Paper>
        <Group gap="xs">
          <CopyFormatted html={result?.html ?? ''} text={result?.text ?? ''} />
        </Group>
      </Stack>
      <OutputBox label="As Markdown" value={result?.markdown ?? ''} copyName="the Markdown" />
      <OutputBox label="As HTML" value={result?.html ?? ''} copyName="the HTML" />
    </>
  )
}

export default function BionicReadingConverter() {
  return <FormTool tool={tool}>{(result) => <Result result={result} />}</FormTool>
}
