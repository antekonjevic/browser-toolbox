import { readJsonValue } from '#lib/data/data-formats.js'
import { writeYaml } from '#lib/data/yaml-format.js'

export const inputLabel = 'JSON'
export const outputLabel = 'YAML'

export function run(input) {
  const value = readJsonValue(input)
  return writeYaml(value)
}

export const examples = [
  {
    input:
      '{\n  "name": "Toolbox",\n  "version": 2,\n  "tags": ["web", "offline"],\n  "owner": {\n    "name": "Ada",\n    "admin": true\n  }\n}',
    output:
      'name: Toolbox\nversion: 2\ntags:\n  - web\n  - offline\nowner:\n  name: Ada\n  admin: true',
  },
]

export const invalid = ['{"name": "x",}', "{'single': 1}"]
