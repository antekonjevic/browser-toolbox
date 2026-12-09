import { List, Stack, Text } from '@mantine/core'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { useFileResult } from '#toolkit/useFileResult.js'
import { inspectFile, outputs } from './tool.js'

export default function FileTypeDetector() {
  const { value: file, error, load } = useFileResult(inspectFile)

  return (
    <ToolFrame>
      <FileDrop
        onFile={load}
        hint="Drop a file here, paste one, or choose a file. Only its first bytes are read, in your browser."
        acceptPaste
      />
      <ToolMessage error={error} />
      {file && (
        <Stack gap="md" aria-live="polite">
          <Text fw={600} style={{ overflowWrap: 'anywhere' }} data-output="name">
            {file.name}
          </Text>
          <Stats outputs={outputs} values={file} />
          {file.notes.length > 0 && (
            <List size="sm" data-output="notes">
              {file.notes.map((note) => (
                <List.Item key={note}>{note}</List.Item>
              ))}
            </List>
          )}
        </Stack>
      )}
    </ToolFrame>
  )
}
