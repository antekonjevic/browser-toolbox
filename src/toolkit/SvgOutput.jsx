import { Button, Group, Paper, Stack, Text } from '@mantine/core'
import { IconDownload } from '@tabler/icons-react'
import { svgDataUri } from '#lib/markup/svg.js'
import { downloadBlob, downloadText } from './download.js'
import { CopyResult } from './parts.jsx'

/** Draws an SVG document into a PNG of the given size in pixels. */
export async function svgToPng(svg, width, height) {
  const image = new Image()
  image.src = svgDataUri(svg)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(image, 0, 0, width, height)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

/** The size in pixels of one PNG on offer: fixed, or a multiple of the SVG's own size. */
function pngSize(svg, { width, height, scale }) {
  if (!scale) return { width, height }
  const [, ownWidth, ownHeight] = /<svg[^>]* width="([\d.]+)" height="([\d.]+)"/.exec(svg)
  return { width: Math.round(ownWidth * scale), height: Math.round(ownHeight * scale) }
}

/**
 * An image a tool has drawn as SVG: a preview, and buttons to save it as SVG
 * or as PNG. `png` lists the PNG sizes on offer as { label, width, height }
 * or { label, scale }, with an optional file name `suffix`; `name` is the file
 * name without its extension. The preview is an <img>, so nothing inside the
 * SVG can run.
 */
export function SvgOutput({ svg, name, alt, png = [], width, children }) {
  return (
    <Stack gap="xs">
      <Paper withBorder p="md" bg="var(--mantine-color-default-hover)">
        {svg ? (
          <img
            src={svgDataUri(svg)}
            alt={alt}
            data-output="image"
            style={{ display: 'block', margin: '0 auto', width, maxWidth: '100%', height: 'auto' }}
          />
        ) : (
          <Text size="sm" c="dimmed" ta="center">
            The image appears here.
          </Text>
        )}
      </Paper>
      <Group gap="xs">
        <Button
          variant="default"
          leftSection={<IconDownload size={16} />}
          disabled={!svg}
          onClick={() => downloadText(svg, `${name}.svg`, 'image/svg+xml')}
        >
          Download SVG
        </Button>
        {png.map((size) => (
          <Button
            key={size.label}
            variant="default"
            leftSection={<IconDownload size={16} />}
            disabled={!svg}
            onClick={async () => {
              const { width: pixels, height: lines } = pngSize(svg, size)
              downloadBlob(await svgToPng(svg, pixels, lines), `${name}${size.suffix ?? ''}.png`)
            }}
          >
            {size.label}
          </Button>
        ))}
        <CopyResult value={svg ?? ''} name="SVG" />
        {children}
      </Group>
    </Stack>
  )
}
