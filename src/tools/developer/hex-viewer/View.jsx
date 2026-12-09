import { Button, Group, Stack, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { formatSize } from '#toolkit/format.js'
import { OutputBox, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { useToolResult } from '#toolkit/useToolResult.js'
import { pageCount, pageOfOffset, readPage } from './tool.js'

export default function HexViewer() {
  // `opened` counts the files, so that the same file chosen twice is read twice.
  const [view, setView] = useState({ file: null, opened: 0, page: 0 })
  const [offset, setOffset] = useState('')
  const [problem, setProblem] = useState(null)
  const { file, opened, page } = view
  const result = useToolResult(() => (file ? readPage(file, page) : undefined), `${opened}:${page}`)
  const pages = file ? pageCount(file.size) : 1

  const open = (chosen) => {
    setView({ file: chosen, opened: opened + 1, page: 0 })
    setOffset('')
    setProblem(null)
  }
  const show = (next) => setView({ ...view, page: next })
  const jump = (event) => {
    event.preventDefault()
    try {
      show(pageOfOffset(offset, file.size))
      setProblem(null)
    } catch (caught) {
      setProblem(caught)
    }
  }

  return (
    <ToolFrame>
      <FileDrop
        onFile={open}
        hint="Drop a file here, paste one, or choose a file. It is read in your browser, a page at a time."
        acceptPaste
      />
      {file && (
        <Stack gap="md">
          <div data-output="info">
            <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
              {file.name}
            </Text>
            <Text size="sm">{formatSize(file.size)}</Text>
          </div>
          <OutputBox label="Hex dump" value={result.value?.text ?? ''} minRows={12} />
          <Text size="sm" aria-live="polite" data-output="range">
            {result.value?.range}
            {pages > 1 && ` (page ${page + 1} of ${pages})`}
          </Text>
          {pages > 1 && (
            <Group align="flex-end">
              <Button variant="default" onClick={() => show(page - 1)} disabled={page === 0}>
                Previous page
              </Button>
              <Button
                variant="default"
                onClick={() => show(page + 1)}
                disabled={page === pages - 1}
              >
                Next page
              </Button>
              <form onSubmit={jump}>
                <Group align="flex-end" gap="xs">
                  <TextInput
                    label="Go to offset"
                    placeholder="0x1000"
                    value={offset}
                    onChange={(event) => setOffset(event.currentTarget.value)}
                    autoComplete="off"
                    spellCheck={false}
                    w={140}
                  />
                  <Button type="submit" variant="default">
                    Go
                  </Button>
                </Group>
              </form>
            </Group>
          )}
          <ToolMessage error={problem ?? result.error} />
        </Stack>
      )}
    </ToolFrame>
  )
}
