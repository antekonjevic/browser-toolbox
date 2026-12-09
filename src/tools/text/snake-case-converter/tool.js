import { constantCase, snakeCase } from '#lib/text/case.js'
import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Names or phrases (one per line)'
export const outputLabel = 'snake_case'

export const options = [
  { id: 'capitals', type: 'switch', label: 'Capital letters (CONSTANT_CASE)', default: false },
]

export const run = (input, { capitals }) =>
  mapLines(input, (line) => (capitals ? constantCase(line) : snakeCase(line)))

export const examples = [
  {
    input: 'userFirstName\nBackgroundColor\nmax retry count',
    output: 'user_first_name\nbackground_color\nmax_retry_count',
  },
  {
    input: 'maxRetryCount\napi-base-url',
    options: { capitals: true },
    output: 'MAX_RETRY_COUNT\nAPI_BASE_URL',
  },
  { input: 'parseHTTPResponse', output: 'parse_http_response' },
]
