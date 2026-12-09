import { Button } from '@mantine/core'
import { IconDownload } from '@tabler/icons-react'
import { svgDataUri } from '#lib/markup/svg.js'
import { downloadText } from '#toolkit/download.js'
import { FormTool } from '#toolkit/FormTool.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import * as tool from './tool.js'

function Sheet({ result }) {
  const image = svgDataUri(result.svg)
  return (
    <PrintArea
      page={result.page}
      margin={result.margin}
      label="Graph paper"
      preview={
        <img
          src={image}
          alt={`Graph paper: ${result.summary}`}
          data-output="image"
          style={{
            display: 'block',
            margin: '0 auto',
            width: 300,
            maxWidth: '100%',
            height: 'auto',
          }}
        />
      }
      actions={
        <Button
          variant="default"
          leftSection={<IconDownload size={16} />}
          onClick={() => downloadText(result.svg, `${result.name}.svg`, 'image/svg+xml')}
        >
          Download SVG
        </Button>
      }
    >
      <img src={image} alt="" style={{ display: 'block', width: '100%' }} />
    </PrintArea>
  )
}

export default function GraphPaperGenerator() {
  return <FormTool tool={tool}>{(result) => result && <Sheet result={result} />}</FormTool>
}
