import { FormTool } from '#toolkit/FormTool.jsx'
import { OutputBox } from '#toolkit/parts.jsx'
import { SvgOutput } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

const PNG_SIZES = [
  { label: 'Download PNG', scale: 1 },
  { label: 'PNG at 2×', scale: 2, suffix: '@2x' },
]

export default function View() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <SvgOutput svg={result?.svg} name="blob" alt="A blob shape" png={PNG_SIZES} width={480} />
          <OutputBox label={tool.outputLabel} value={result?.text ?? ''} />
        </>
      )}
    </FormTool>
  )
}
