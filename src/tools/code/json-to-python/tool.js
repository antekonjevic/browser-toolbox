import { ROOT_NAME_FIELD } from '#lib/codegen/json-shape.js'
import { jsonToPython } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Python'

export const options = [ROOT_NAME_FIELD]

export const run = (input, { rootName }) => jsonToPython(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      'from __future__ import annotations\n\nfrom dataclasses import dataclass\nfrom typing import Any\n\n\n@dataclass\nclass Address:\n    city: str\n    zip_code: str\n\n\n@dataclass\nclass Root:\n    id: int\n    name: str\n    email: Any\n    tags: list[str]\n    address: Address',
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    options: { rootName: 'Task' },
    output:
      'from __future__ import annotations\n\nfrom dataclasses import dataclass\nfrom typing import Optional\n\n\n@dataclass\nclass TaskItem:\n    id: int\n    title: str\n    done: Optional[bool] = None\n    score: Optional[float] = None\n\n\nTask = list[TaskItem]',
  },
]

export const invalid = ['{"id": 1,}', { input: '{"a": 1}', options: { rootName: '123' } }]
