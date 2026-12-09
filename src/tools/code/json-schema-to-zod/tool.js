import { SCHEMA_NAME_FIELD, schemaToZod } from '#lib/codegen/json-schema.js'

export const inputLabel = 'JSON Schema'
export const outputLabel = 'Zod schema'

export const options = [SCHEMA_NAME_FIELD]

export const run = (input, { rootName }) => schemaToZod(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "title": "Product",\n  "type": "object",\n  "required": ["id", "name", "price"],\n  "properties": {\n    "id": { "type": "integer", "minimum": 1 },\n    "name": { "type": "string", "minLength": 1, "description": "Shown in the shop" },\n    "price": { "type": "number", "exclusiveMinimum": 0 },\n    "status": { "enum": ["draft", "active"] },\n    "tags": { "type": "array", "items": { "type": "string" } },\n    "maker": { "$ref": "#/$defs/maker" }\n  },\n  "$defs": {\n    "maker": {\n      "type": "object",\n      "required": ["name"],\n      "properties": {\n        "name": { "type": "string" },\n        "email": { "type": ["string", "null"], "format": "email" }\n      }\n    }\n  }\n}',
    output:
      "import { z } from 'zod'\n\nexport const MakerSchema = z.object({\n  name: z.string(),\n  email: z.string().email().nullable().optional(),\n})\nexport type Maker = z.infer<typeof MakerSchema>\n\nexport const ProductSchema = z.object({\n  id: z.number().int().min(1),\n  name: z.string().min(1).describe('Shown in the shop'),\n  price: z.number().gt(0),\n  status: z.enum(['draft', 'active']).optional(),\n  tags: z.array(z.string()).optional(),\n  maker: MakerSchema.optional(),\n})\nexport type Product = z.infer<typeof ProductSchema>",
  },
  {
    input:
      '{\n  "type": "array",\n  "items": {\n    "anyOf": [{ "type": "string" }, { "type": "integer" }]\n  }\n}',
    options: {
      rootName: 'Values',
    },
    output:
      "import { z } from 'zod'\n\nexport const ValuesSchema = z.array(z.union([z.string(), z.number().int()]))\nexport type Values = z.infer<typeof ValuesSchema>",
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
