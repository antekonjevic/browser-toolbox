import { ROOT_NAME_FIELD } from '#lib/codegen/json-shape.js'
import { jsonToTypeScript } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'TypeScript'

export const options = [ROOT_NAME_FIELD]

export const run = (input, { rootName }) => jsonToTypeScript(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      'export interface Root {\n  id: number;\n  name: string;\n  email: null;\n  tags: string[];\n  address: Address;\n}\n\nexport interface Address {\n  city: string;\n  zip_code: string;\n}',
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    options: { rootName: 'Task' },
    output:
      'export type Task = TaskItem[];\n\nexport interface TaskItem {\n  id: number;\n  title: string;\n  done?: boolean;\n  score?: number;\n}',
  },
]

export const invalid = ['{"id": 1,}', { input: '{"a": 1}', options: { rootName: '123' } }]
