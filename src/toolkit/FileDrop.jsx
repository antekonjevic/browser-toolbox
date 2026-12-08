import { Button, FileButton, Paper, Stack, Text } from '@mantine/core'
import { IconUpload } from '@tabler/icons-react'
import { useEffect, useEffectEvent, useState } from 'react'

/**
 * Where a tool takes a file: dropped on the area, chosen with the button, or
 * (with `acceptPaste`) pasted anywhere on the page. Files never leave the
 * browser; `onFile` receives the File.
 */
export function FileDrop({
  onFile,
  accept,
  buttonLabel = 'Choose a file',
  hint,
  acceptPaste = false,
}) {
  const [dragging, setDragging] = useState(false)

  const onPaste = useEffectEvent((event) => {
    const [file] = event.clipboardData?.files ?? []
    if (!file) return
    event.preventDefault()
    onFile(file)
  })
  useEffect(() => {
    if (!acceptPaste) return
    const listener = (event) => onPaste(event)
    document.addEventListener('paste', listener)
    return () => document.removeEventListener('paste', listener)
  }, [acceptPaste])

  return (
    <Paper
      withBorder
      p="lg"
      data-file-drop
      data-dragging={dragging || undefined}
      style={{
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: dragging ? 'var(--mantine-primary-color-filled)' : undefined,
      }}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        // Moving onto a child element is not leaving.
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        const [file] = event.dataTransfer.files
        if (file) onFile(file)
      }}
    >
      <Stack align="center" gap="xs">
        <IconUpload size={28} aria-hidden />
        <Text ta="center">{hint}</Text>
        <FileButton accept={accept} onChange={(file) => file && onFile(file)}>
          {(props) => (
            <Button variant="default" {...props}>
              {buttonLabel}
            </Button>
          )}
        </FileButton>
      </Stack>
    </Paper>
  )
}
