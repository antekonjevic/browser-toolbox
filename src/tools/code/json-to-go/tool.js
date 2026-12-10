import { ROOT_NAME_FIELD } from '#lib/codegen/json-shape.js'
import { jsonToGo } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Go'

export const options = [ROOT_NAME_FIELD]

export const run = (input, { rootName }) => jsonToGo(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      'type Root struct {\n\tID      int64    `json:"id"`\n\tName    string   `json:"name"`\n\tEmail   any      `json:"email"`\n\tTags    []string `json:"tags"`\n\tAddress Address  `json:"address"`\n}\n\ntype Address struct {\n\tCity    string `json:"city"`\n\tZipCode string `json:"zip_code"`\n}',
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    options: { rootName: 'Task' },
    output:
      'type Task []TaskItem\n\ntype TaskItem struct {\n\tID    int64    `json:"id"`\n\tTitle string   `json:"title"`\n\tDone  *bool    `json:"done,omitempty"`\n\tScore *float64 `json:"score,omitempty"`\n}',
  },
]

export const invalid = ['{"id": 1,}', { input: '{"a": 1}', options: { rootName: '123' } }]
