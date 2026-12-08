import { jsonToSchema } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'JSON Schema'

export const run = (input) => jsonToSchema(input)

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      '{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "type": "object",\n  "properties": {\n    "id": {\n      "type": "integer"\n    },\n    "name": {\n      "type": "string"\n    },\n    "email": {\n      "type": "null"\n    },\n    "tags": {\n      "type": "array",\n      "items": {\n        "type": "string"\n      }\n    },\n    "address": {\n      "type": "object",\n      "properties": {\n        "city": {\n          "type": "string"\n        },\n        "zip_code": {\n          "type": "string"\n        }\n      },\n      "required": [\n        "city",\n        "zip_code"\n      ]\n    }\n  },\n  "required": [\n    "id",\n    "name",\n    "email",\n    "tags",\n    "address"\n  ]\n}',
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    output:
      '{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "type": "array",\n  "items": {\n    "type": "object",\n    "properties": {\n      "id": {\n        "type": "integer"\n      },\n      "title": {\n        "type": "string"\n      },\n      "done": {\n        "type": "boolean"\n      },\n      "score": {\n        "type": "number"\n      }\n    },\n    "required": [\n      "id",\n      "title"\n    ]\n  }\n}',
  },
]

export const invalid = ['{"id": 1,}', '[1, 2']
