import { ROOT_NAME_FIELD } from '#lib/codegen/json-shape.js'
import { jsonToZod } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Zod schema'

export const options = [ROOT_NAME_FIELD]

export const run = (input, { rootName }) => jsonToZod(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      "import { z } from 'zod'\n\nexport const AddressSchema = z.object({\n  city: z.string(),\n  zip_code: z.string(),\n})\nexport type Address = z.infer<typeof AddressSchema>\n\nexport const RootSchema = z.object({\n  id: z.number().int(),\n  name: z.string(),\n  email: z.null(),\n  tags: z.array(z.string()),\n  address: AddressSchema,\n})\nexport type Root = z.infer<typeof RootSchema>",
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    options: { rootName: 'Task' },
    output:
      "import { z } from 'zod'\n\nexport const TaskItemSchema = z.object({\n  id: z.number().int(),\n  title: z.string(),\n  done: z.boolean().optional(),\n  score: z.number().optional(),\n})\nexport type TaskItem = z.infer<typeof TaskItemSchema>\n\nexport const TaskSchema = z.array(TaskItemSchema)\nexport type Task = z.infer<typeof TaskSchema>",
  },
]

export const invalid = ['{"id": 1,}', { input: '{"a": 1}', options: { rootName: '123' } }]
