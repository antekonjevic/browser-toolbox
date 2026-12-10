import { Button, FileButton, Group, Paper, Stack, Text, Textarea } from '@mantine/core'
import { IconDownload, IconUpload } from '@tabler/icons-react'
import { useState } from 'react'
import { svgDataUri } from '#lib/markup/svg.js'
import { downloadBlob, downloadText } from '#toolkit/download.js'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import { svgToPng } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

const BACKGROUNDS = {
  checks: 'repeating-conic-gradient(#dee2e6 0% 25%, #ffffff 0% 50%) 50% / 16px 16px',
  white: '#ffffff',
  dark: '#212529',
}

/** The code, typed, pasted or read from a file. */
function CodeField({ field, value, error, onChange }) {
  return (
    <Stack gap="xs">
      <Textarea
        label={field.label}
        error={error}
        value={value}
        placeholder={field.placeholder}
        onChange={(event) => onChange(event.currentTarget.value)}
        autosize
        minRows={field.rows}
        maxRows={12}
        spellCheck={false}
        autoComplete="off"
        styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
      />
      <Group>
        <FileButton
          accept=".svg,image/svg+xml"
          onChange={async (file) => file && onChange(await file.text())}
        >
          {(props) => (
            <Button variant="default" leftSection={<IconUpload size={16} />} {...props}>
              Open an SVG file
            </Button>
          )}
        </FileButton>
      </Group>
    </Stack>
  )
}

/** The image, drawn as an <img>: nothing inside it can run or load. */
function Image({ result }) {
  // The code the browser could not draw, to say so until the code changes.
  const [broken, setBroken] = useState(null)
  if (!result) return null
  const { image, width, height } = result
  const png = (scale) => async () =>
    downloadBlob(
      await svgToPng(image, Math.round(width * scale), Math.round(height * scale)),
      scale === 1 ? 'image.png' : `image@${scale}x.png`,
    )
  return (
    <Stack gap="xs">
      <Paper withBorder p="md" style={{ background: BACKGROUNDS[result.background] }}>
        {broken === image ? (
          <Text size="sm" c="#495057" bg="#ffffff" p="xs" data-output="broken">
            The browser cannot draw this code. An SVG must be well-formed: every tag closed, every
            attribute value in quotes.
          </Text>
        ) : (
          <img
            src={svgDataUri(image)}
            alt="The SVG image"
            data-output="image"
            onError={() => setBroken(image)}
            style={{ display: 'block', margin: '0 auto', maxWidth: '100%', maxHeight: 420 }}
          />
        )}
      </Paper>
      <Group gap="xs">
        <Button
          variant="default"
          leftSection={<IconDownload size={16} />}
          disabled={broken === image}
          onClick={png(1)}
        >
          Download PNG
        </Button>
        <Button
          variant="default"
          leftSection={<IconDownload size={16} />}
          disabled={broken === image}
          onClick={png(2)}
        >
          PNG at 2×
        </Button>
        <Button
          variant="default"
          leftSection={<IconDownload size={16} />}
          onClick={() => downloadText(image, 'image.svg', 'image/svg+xml')}
        >
          Download SVG
        </Button>
      </Group>
    </Stack>
  )
}

export default function SvgViewer() {
  return (
    <StatsTool tool={tool} fieldTypes={{ textarea: CodeField }}>
      {(result) => <Image result={result} />}
    </StatsTool>
  )
}
