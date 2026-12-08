import { ToolError } from '../../lib/tool-error.js'

export const options = [{ id: 'plus', type: 'switch', label: 'Read + as a space', default: true }]

export function run(input, { plus }) {
  try {
    return decodeURIComponent(plus ? input.replaceAll('+', ' ') : input)
  } catch {
    throw new ToolError(
      'This contains a % that is not followed by a valid encoded character, such as %20 or %C3%A9.',
    )
  }
}

export const examples = [
  { input: 'a%20b%26c%3Dd%2F%C3%A9', output: 'a b&c=d/é' },
  { input: 'name=Zo%C3%AB+Smith', output: 'name=Zoë Smith' },
  { input: '1+1%3D2', options: { plus: false }, output: '1+1=2' },
]

export const invalid = ['100%', '%E9', '%zz']
