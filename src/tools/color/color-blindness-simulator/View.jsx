import { Button, Group, NativeSelect, Stack, Table, Text, Title } from '@mantine/core'
import { IconDownload } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { DEFICIENCIES, simulatePixels } from '#lib/color/vision.js'
import { downloadBlob } from '#toolkit/download.js'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { ToolMessage } from '#toolkit/parts.jsx'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import { ToolError } from '#toolkit/tool-error.js'
import * as tool from './tool.js'

const COLUMNS = [{ value: 'normal', label: 'Normal vision' }, ...DEFICIENCIES]
// A larger picture is made smaller first, so that it changes at once.
const LONGEST_SIDE = 1600

function Colors({ result }) {
  if (!result) return null
  return (
    <Table.ScrollContainer minWidth={640}>
      <Table data-output="colors">
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">Color</Table.Th>
            {COLUMNS.map(({ value, label, about }) => (
              <Table.Th key={value} scope="col">
                {label}
                {about && (
                  <Text size="xs" c="dimmed" fw={400}>
                    {about}
                  </Text>
                )}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {result.rows.map((row, index) => (
            <Table.Tr key={index}>
              <Table.Th scope="row">{row.name}</Table.Th>
              {COLUMNS.map(({ value }) => (
                <Table.Td key={value}>
                  <div
                    aria-hidden="true"
                    style={{
                      height: 32,
                      borderRadius: 4,
                      border: '1px solid var(--mantine-color-default-border)',
                      background: row[value],
                    }}
                  />
                  <Text size="xs" ff="monospace" mt={2}>
                    {row[value]}
                  </Text>
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}

/** A picture of the user's own, drawn the way each kind of vision sees it. */
function Picture() {
  const [picture, setPicture] = useState(null)
  const [error, setError] = useState(null)
  const [vision, setVision] = useState('deuteranopia')
  const canvas = useRef(null)

  const load = async (file) => {
    try {
      const image = await createImageBitmap(file)
      setPicture({ image, name: file.name.replace(/\.[^.]+$/, '') })
      setError(null)
    } catch {
      setPicture(null)
      setError(new ToolError('This file is not a picture the browser can show.'))
    }
  }

  useEffect(() => {
    if (!picture) return
    const { image } = picture
    const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height))
    const target = canvas.current
    target.width = Math.max(1, Math.round(image.width * scale))
    target.height = Math.max(1, Math.round(image.height * scale))
    const context = target.getContext('2d', { willReadFrequently: true })
    context.drawImage(image, 0, 0, target.width, target.height)
    if (vision === 'normal') return
    const pixels = context.getImageData(0, 0, target.width, target.height)
    simulatePixels(pixels.data, vision)
    context.putImageData(pixels, 0, 0)
  }, [picture, vision])

  const label = COLUMNS.find(({ value }) => value === vision).label
  return (
    <Stack gap="xs" component="section" aria-labelledby="picture-title">
      <Title order={2} size="h4" id="picture-title">
        Or try a picture
      </Title>
      <FileDrop
        onFile={load}
        accept="image/*"
        buttonLabel="Choose a picture"
        hint="Drop a picture here, paste one, or choose a file. It stays in your browser."
        acceptPaste
      />
      <ToolMessage error={error} />
      {picture && (
        <>
          <NativeSelect
            label="Show the picture with"
            data={COLUMNS.map(({ value, label: name, about }) => ({
              value,
              label: about ? `${name} (${about})` : name,
            }))}
            value={vision}
            onChange={(event) => setVision(event.currentTarget.value)}
          />
          <canvas
            ref={canvas}
            role="img"
            aria-label={`The picture as seen with ${label.toLowerCase()}`}
            data-output="picture"
            style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 4 }}
          />
          <Group>
            <Button
              variant="default"
              leftSection={<IconDownload size={16} />}
              onClick={() =>
                canvas.current.toBlob((blob) => downloadBlob(blob, `${picture.name}-${vision}.png`))
              }
            >
              Download PNG
            </Button>
          </Group>
        </>
      )}
    </Stack>
  )
}

export default function ColorBlindnessSimulator() {
  return (
    <StatsTool tool={tool}>
      {(result) => (
        <>
          <Colors result={result} />
          <Picture />
        </>
      )}
    </StatsTool>
  )
}
