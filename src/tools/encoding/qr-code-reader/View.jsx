import { Anchor, Group, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import { QR_APP_URL } from '#site/config.js'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { OutputBox, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { ToolError } from '#toolkit/tool-error.js'
import { readingSize, readQr } from './tool.js'

/** The pixels of an image file, drawn on white at a size that reads well. */
async function imagePixels(file) {
  let image
  try {
    image = await createImageBitmap(file)
  } catch {
    throw new ToolError(
      'This file could not be read as an image. Choose a PNG, JPEG, GIF or WebP file.',
    )
  }
  try {
    const { width, height, smooth } = readingSize(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { willReadFrequently: true })
    // A see-through background would be read as black.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingEnabled = smooth
    context.drawImage(image, 0, 0, width, height)
    return context.getImageData(0, 0, width, height)
  } finally {
    image.close()
  }
}

const NOTES = {
  'Web address': 'Check the address before you open it: a QR code can lead anywhere.',
  'Sign-in secret for an authenticator app':
    'Keep this to yourself: whoever has it can make your sign-in codes.',
}

export default function QrCodeReader() {
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  // Only the most recent picture counts when several are read at once.
  const latest = useRef(0)

  async function load(file) {
    const run = ++latest.current
    try {
      const read = readQr(await imagePixels(file))
      if (run !== latest.current) return
      setResult({ ...read, name: file.name })
      setError(null)
    } catch (caught) {
      if (run !== latest.current) return
      // A ToolError is about the picture; anything else is a bug worth seeing.
      if (caught?.name !== 'ToolError') console.error(caught)
      setResult(null)
      setError(caught)
    }
  }

  return (
    <ToolFrame>
      <FileDrop
        onFile={load}
        accept="image/*"
        buttonLabel="Choose an image"
        hint="Drop a picture or screenshot of a QR code here, paste one, or choose a file."
        acceptPaste
      />
      <ToolMessage error={error} />
      <div aria-live="polite">
        {result && (
          <Stack gap="md">
            <div data-output="info">
              <Text fw={600}>{result.kind}</Text>
              {NOTES[result.kind] && <Text size="sm">{NOTES[result.kind]}</Text>}
            </div>
            {result.details.length > 0 && (
              <dl data-output="details" style={{ margin: 0 }}>
                {result.details.map((detail) => (
                  <Group key={detail.label} gap="xs" wrap="nowrap" align="baseline">
                    <Text component="dt" size="sm" c="dimmed" w={130} style={{ flexShrink: 0 }}>
                      {detail.label}
                    </Text>
                    <Text component="dd" m={0} ff="monospace" style={{ overflowWrap: 'anywhere' }}>
                      {detail.value}
                    </Text>
                  </Group>
                ))}
              </dl>
            )}
            <OutputBox label="Content of the QR code" value={result.text} />
          </Stack>
        )}
      </div>
      <Text size="sm">
        To make a QR code, use the{' '}
        <Anchor href={QR_APP_URL} underline="always">
          QR code generator
        </Anchor>
        .
      </Text>
    </ToolFrame>
  )
}
