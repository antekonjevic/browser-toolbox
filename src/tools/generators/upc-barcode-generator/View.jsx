import { Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import { SvgOutput } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

export default function UpcBarcodeGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <SvgOutput
            svg={result?.svg}
            name={result ? `upc-${result.number}` : 'upc'}
            alt={result ? `UPC-A barcode for ${result.number}` : ''}
            png={[{ label: 'Download PNG', scale: 3 }]}
          />
          {result && (
            <Text size="sm">
              Full number with its check digit:{' '}
              <Text span ff="monospace" fw={600} data-output="number">
                {result.number}
              </Text>
            </Text>
          )}
        </>
      )}
    </FormTool>
  )
}
