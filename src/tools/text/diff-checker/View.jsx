import { Comparison } from '#toolkit/Comparison.jsx'
import { FormTool } from '#toolkit/FormTool.jsx'
import * as tool from './tool.js'

export default function DiffChecker() {
  return <FormTool tool={tool}>{(result) => <Comparison result={result} />}</FormTool>
}
