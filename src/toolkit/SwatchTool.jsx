import { FormTool } from './FormTool.jsx'
import { OutputBox } from './parts.jsx'
import { Swatches } from './Swatches.jsx'

/**
 * A form that makes colors. The tool exports `fields` and `outputLabel`, and
 * its `build` returns { colors, text }: the colors to show, each with a label,
 * and the text to copy.
 */
export function SwatchTool({ tool }) {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <Swatches colors={result?.colors ?? []} size={48} named />
          <OutputBox label={tool.outputLabel} value={result?.text ?? ''} />
        </>
      )}
    </FormTool>
  )
}
