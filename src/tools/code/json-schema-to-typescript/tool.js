import { SCHEMA_NAME_FIELD, schemaToTypeScript } from '#lib/codegen/json-schema.js'

export const inputLabel = 'JSON Schema'
export const outputLabel = 'TypeScript'

export const options = [SCHEMA_NAME_FIELD]

export const run = (input, { rootName }) => schemaToTypeScript(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "title": "Product",\n  "type": "object",\n  "required": ["id", "name", "price"],\n  "properties": {\n    "id": { "type": "integer", "minimum": 1 },\n    "name": { "type": "string", "minLength": 1, "description": "Shown in the shop" },\n    "price": { "type": "number", "exclusiveMinimum": 0 },\n    "status": { "enum": ["draft", "active"] },\n    "tags": { "type": "array", "items": { "type": "string" } },\n    "maker": { "$ref": "#/$defs/maker" }\n  },\n  "$defs": {\n    "maker": {\n      "type": "object",\n      "required": ["name"],\n      "properties": {\n        "name": { "type": "string" },\n        "email": { "type": ["string", "null"], "format": "email" }\n      }\n    }\n  }\n}',
    output:
      'export interface Product {\n  id: number;\n  /** Shown in the shop */\n  name: string;\n  price: number;\n  status?: "draft" | "active";\n  tags?: string[];\n  maker?: Maker;\n}\n\nexport interface Maker {\n  name: string;\n  email?: string | null;\n}',
  },
  {
    input:
      '{\n  "type": "array",\n  "items": {\n    "anyOf": [{ "type": "string" }, { "type": "integer" }]\n  }\n}',
    options: {
      rootName: 'Values',
    },
    output: 'export type Values = (string | number)[];',
  },
]

export const invalid = [
  '{"type": "object",}',
  '[]',
  '{"properties": {"a": 5}}',
  {
    input: '{}',
    options: {
      rootName: '123',
    },
  },
]
