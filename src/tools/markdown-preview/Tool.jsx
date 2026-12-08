import { Group, Paper, SimpleGrid, Stack, Text, Textarea, Typography } from '@mantine/core'
import { useDeferredValue, useMemo, useState } from 'react'
import { CopyResult, ExampleBlock, Sample, ToolFrame } from '../../components/tool/parts.jsx'
import { SAMPLE, renderMarkdown } from './tool.js'

export default function MarkdownPreview() {
  const [text, setText] = useState('')
  // Typing stays smooth in long documents: the preview can lag a keystroke behind.
  const deferred = useDeferredValue(text)
  const html = useMemo(() => renderMarkdown(deferred), [deferred])

  return (
    <ToolFrame>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Textarea
          label="Markdown"
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          autosize
          minRows={12}
          maxRows={30}
          spellCheck={false}
          styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
        />
        <Stack gap={4} component="section" aria-labelledby="markdown-preview">
          <Text id="markdown-preview" size="sm" fw={500}>
            Preview
          </Text>
          <Paper withBorder p="md" mih={12 * 24} style={{ overflowWrap: 'anywhere' }}>
            {html ? (
              <Typography>
                {/* Sanitised by DOMPurify in renderMarkdown. */}
                <div data-output="preview" dangerouslySetInnerHTML={{ __html: html }} />
              </Typography>
            ) : (
              <Text size="sm" c="dimmed">
                The formatted text appears here.
              </Text>
            )}
          </Paper>
        </Stack>
      </SimpleGrid>
      <Group>
        <CopyResult value={html} name="HTML" />
      </Group>
      <ExampleBlock onTry={() => setText(SAMPLE)}>
        <Sample label="Markdown">{SAMPLE}</Sample>
      </ExampleBlock>
    </ToolFrame>
  )
}
