import { RowsField } from '#toolkit/RowsField.jsx'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

export default function UnitPriceCalculator() {
  return <StatsTool tool={tool} fieldTypes={{ items: RowsField }} />
}
