import { FormTool } from '#toolkit/FormTool.jsx'
import { SvgOutput } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

const PNG_SIZES = [
  { label: 'Download PNG', scale: 1 },
  { label: 'PNG at 2×', scale: 2, suffix: '@2x' },
]

export default function PlaceholderImageGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <SvgOutput
          svg={result?.svg}
          name={result ? `placeholder-${result.width}x${result.height}` : 'placeholder'}
          alt={
            result
              ? `Placeholder image, ${result.width} by ${result.height} pixels: ${result.label}`
              : ''
          }
          png={PNG_SIZES}
        />
      )}
    </FormTool>
  )
}
