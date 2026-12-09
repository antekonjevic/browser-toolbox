import { FormTool } from '#toolkit/FormTool.jsx'
import { SvgOutput } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

export default function BarcodeGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <SvgOutput
          svg={result?.svg}
          name="barcode"
          alt={result ? `Barcode for ${result.text}` : ''}
          png={[{ label: 'Download PNG', scale: 2 }]}
        />
      )}
    </FormTool>
  )
}
