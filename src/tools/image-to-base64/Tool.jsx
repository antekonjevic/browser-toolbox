import { Group, Image, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import { Field } from '../../components/tool/Fields.jsx'
import { FileDrop } from '../../components/tool/FileDrop.jsx'
import { OutputBox, ToolFrame, ToolMessage } from '../../components/tool/parts.jsx'
import { formatSize } from '../../lib/format.js'
import { FORMAT_FIELD, formatOutput, imageToDataUri } from './tool.js'

export default function ImageToBase64() {
  const [image, setImage] = useState(null)
  const [error, setError] = useState(null)
  const [format, setFormat] = useState(FORMAT_FIELD.default)
  const [dimensions, setDimensions] = useState(null)
  // Only the most recent file counts when several are read at once.
  const latest = useRef(0)

  async function load(file) {
    const run = ++latest.current
    try {
      const dataUri = await imageToDataUri(file)
      if (run !== latest.current) return
      setImage({ name: file.name, size: file.size, dataUri })
      setDimensions(null)
      setError(null)
    } catch (caught) {
      if (run !== latest.current) return
      // A ToolError is about the file; anything else is a bug worth seeing.
      if (caught?.name !== 'ToolError') console.error(caught)
      setImage(null)
      setError(caught)
    }
  }

  const base64Length = image ? image.dataUri.length - image.dataUri.indexOf(',') - 1 : 0

  return (
    <ToolFrame>
      <FileDrop
        onFile={load}
        accept="image/*"
        buttonLabel="Choose an image"
        hint="Drop an image here, paste one, or choose a file."
        acceptPaste
      />
      <ToolMessage error={error} />
      {image && (
        <Stack gap="md">
          <Group align="flex-start" gap="md" wrap="nowrap">
            <Image
              src={image.dataUri}
              alt={`Preview of ${image.name}`}
              // A fixed box: large photos are scaled down, small icons up and kept crisp.
              w={120}
              h={120}
              fit="contain"
              radius="sm"
              bg="var(--mantine-color-default-hover)"
              style={{
                flexShrink: 0,
                imageRendering:
                  dimensions && Math.max(...dimensions) < 120 ? 'pixelated' : undefined,
              }}
              onLoad={(event) =>
                setDimensions([event.currentTarget.naturalWidth, event.currentTarget.naturalHeight])
              }
            />
            <div data-output="info">
              <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
                {image.name}
              </Text>
              <Text size="sm">
                {formatSize(image.size)}, {formatSize(base64Length)} as Base64
              </Text>
              {dimensions?.[0] > 0 && (
                <Text size="sm">
                  {dimensions[0]} × {dimensions[1]} pixels
                </Text>
              )}
            </div>
          </Group>
          <Field field={FORMAT_FIELD} value={format} onChange={setFormat} />
          <OutputBox label="Output" value={formatOutput(image.dataUri, format, image.name)} />
        </Stack>
      )}
    </ToolFrame>
  )
}
