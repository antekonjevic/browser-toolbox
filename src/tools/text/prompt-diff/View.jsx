import { Comparison } from '#toolkit/Comparison.jsx'
import { FormTool } from '#toolkit/FormTool.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

export default function PromptDiff() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <Stats outputs={tool.outputs} values={result} />
          <Comparison result={result} />
        </>
      )}
    </FormTool>
  )
}
