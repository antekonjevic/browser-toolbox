import { DocumentTool } from '#lib/documents/DocumentTool.jsx'
import * as tool from './tool.js'

export default function PurchaseOrderGenerator() {
  return <DocumentTool tool={tool} />
}
