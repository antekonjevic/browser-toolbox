import { FormTool } from '#toolkit/FormTool.jsx'
import { PasswordField } from '#toolkit/PasswordField.jsx'
import * as tool from './tool.js'

const fieldTypes = { password: PasswordField }

export default function EncryptText() {
  return <FormTool tool={tool} fieldTypes={fieldTypes} />
}
