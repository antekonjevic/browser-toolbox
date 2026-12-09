import { camelCase, pascalCase } from '#lib/text/case.js'
import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Names or phrases (one per line)'
export const outputLabel = 'camelCase'

export const options = [
  { id: 'capital', type: 'switch', label: 'Capital first letter (PascalCase)', default: false },
]

export const run = (input, { capital }) =>
  mapLines(input, (line) => (capital ? pascalCase(line) : camelCase(line)))

export const examples = [
  {
    input: 'user first name\nbackground-color\nPARSE_HTTP_RESPONSE',
    output: 'userFirstName\nbackgroundColor\nparseHttpResponse',
  },
  {
    input: 'user first name\nbackground-color',
    options: { capital: true },
    output: 'UserFirstName\nBackgroundColor',
  },
  { input: 'XMLHttpRequest\n\nalreadyCamelCase', output: 'xmlHttpRequest\n\nalreadyCamelCase' },
]
