import { Button, Switch, Text } from '@mantine/core'
import { IconDownload } from '@tabler/icons-react'
import { useState } from 'react'
import { svgDataUri } from '#lib/markup/svg.js'
import { downloadText } from '#toolkit/download.js'
import { FormTool } from '#toolkit/FormTool.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import * as tool from './tool.js'

function Maze({ result }) {
  const [solved, setSolved] = useState(false)
  const svg = solved ? result.solved : result.svg
  const image = svgDataUri(svg)
  return (
    <>
      <Switch
        label="Show the solution"
        checked={solved}
        onChange={(event) => setSolved(event.currentTarget.checked)}
      />
      <PrintArea
        page={`A4 ${result.landscape ? 'landscape' : 'portrait'}`}
        label="Maze"
        preview={
          <img
            src={image}
            alt={`${result.summary}${solved ? ', with the way through drawn in' : ''}`}
            data-output="image"
            style={{
              display: 'block',
              margin: '0 auto',
              width: '100%',
              maxWidth: 560,
              maxHeight: '70vh',
              objectFit: 'contain',
            }}
          />
        }
        actions={
          <Button
            variant="default"
            leftSection={<IconDownload size={16} />}
            onClick={() =>
              downloadText(svg, `${result.name}${solved ? '-solved' : ''}.svg`, 'image/svg+xml')
            }
          >
            Download SVG
          </Button>
        }
      >
        <img
          src={image}
          alt=""
          style={{
            display: 'block',
            width: '100%',
            // The height of the paper inside its margins, less a little for rounding.
            maxHeight: result.landscape ? '175mm' : '260mm',
            objectFit: 'contain',
          }}
        />
      </PrintArea>
      <Text size="sm" c="dimmed" data-output="steps">
        The way through passes {result.steps} cells.
      </Text>
    </>
  )
}

export default function MazeGenerator() {
  return <FormTool tool={tool}>{(result) => result && <Maze result={result} />}</FormTool>
}
