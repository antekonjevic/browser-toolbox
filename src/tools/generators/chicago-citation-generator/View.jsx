import { FormTool } from '#toolkit/FormTool.jsx'
import { RichOutput } from '#toolkit/RichOutput.jsx'
import * as tool from './tool.js'

export default function ChicagoCitationGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <RichOutput
          result={result}
          label={tool.outputLabel}
          placeholder="Enter at least a title to see the citation."
        />
      )}
    </FormTool>
  )
}
