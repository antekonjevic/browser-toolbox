import { SCHEMA_NAME_FIELD } from '#lib/codegen/json-schema.js'
import { OPENAPI_FORMAT_FIELD, schemaToOpenApi } from '#lib/codegen/json-schema-openapi.js'

export const inputLabel = 'JSON Schema'
export const outputLabel = 'OpenAPI document'

export const options = [OPENAPI_FORMAT_FIELD, SCHEMA_NAME_FIELD]

export const run = (input, { format, rootName }) => schemaToOpenApi(input, { format, rootName })

export const examples = [
  {
    input:
      '{\n  "title": "Product",\n  "type": "object",\n  "required": ["id", "name", "price"],\n  "properties": {\n    "id": { "type": "integer", "minimum": 1 },\n    "name": { "type": "string", "minLength": 1, "description": "Shown in the shop" },\n    "price": { "type": "number", "exclusiveMinimum": 0 },\n    "status": { "enum": ["draft", "active"] },\n    "tags": { "type": "array", "items": { "type": "string" } },\n    "maker": { "$ref": "#/$defs/maker" }\n  },\n  "$defs": {\n    "maker": {\n      "type": "object",\n      "required": ["name"],\n      "properties": {\n        "name": { "type": "string" },\n        "email": { "type": ["string", "null"], "format": "email" }\n      }\n    }\n  }\n}',
    output:
      'openapi: 3.0.3\ninfo:\n  title: Product\n  version: 1.0.0\npaths: {}\ncomponents:\n  schemas:\n    Product:\n      title: Product\n      type: object\n      required:\n        - id\n        - name\n        - price\n      properties:\n        id:\n          type: integer\n          minimum: 1\n        name:\n          type: string\n          minLength: 1\n          description: Shown in the shop\n        price:\n          type: number\n          minimum: 0\n          exclusiveMinimum: true\n        status:\n          enum:\n            - draft\n            - active\n        tags:\n          type: array\n          items:\n            type: string\n        maker:\n          $ref: "#/components/schemas/maker"\n    maker:\n      type: object\n      required:\n        - name\n      properties:\n        name:\n          type: string\n        email:\n          type: string\n          format: email\n          nullable: true',
  },
  {
    input:
      '{\n  "type": "array",\n  "items": {\n    "anyOf": [{ "type": "string" }, { "type": "integer" }]\n  }\n}',
    options: {
      rootName: 'Values',
      format: 'json',
    },
    output:
      '{\n  "openapi": "3.0.3",\n  "info": {\n    "title": "Values",\n    "version": "1.0.0"\n  },\n  "paths": {},\n  "components": {\n    "schemas": {\n      "Values": {\n        "type": "array",\n        "items": {\n          "anyOf": [\n            {\n              "type": "string"\n            },\n            {\n              "type": "integer"\n            }\n          ]\n        }\n      }\n    }\n  }\n}',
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
