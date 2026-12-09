import { Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import { SvgOutput } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

const PNG_SIZES = [
  { label: 'Download PNG', scale: 1 },
  { label: 'PNG at 2×', scale: 2, suffix: '@2x' },
]

export default function WordCloudGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <SvgOutput
            svg={result?.svg}
            name="word-cloud"
            alt={result ? `Word cloud. The most used words: ${result.top}` : ''}
            png={PNG_SIZES}
          />
          <Text size="sm" data-output="summary" aria-live="polite">
            {result?.summary}
          </Text>
        </>
      )}
    </FormTool>
  )
}
