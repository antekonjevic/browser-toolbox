import { ReferenceTool } from '#toolkit/ReferenceTool.jsx'
import * as tool from './tool.js'

export default function GitCheatSheet({ meta }) {
  return <ReferenceTool tool={tool} meta={meta} />
}
