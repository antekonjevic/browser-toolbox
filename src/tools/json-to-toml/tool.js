import { readJsonValue } from '../../lib/data-formats.js'
import { writeToml } from '../../lib/toml-format.js'

export const inputLabel = 'JSON'
export const outputLabel = 'TOML'

export function run(input) {
  const value = readJsonValue(input)
  return writeToml(value)
}

export const examples = [
  {
    input:
      '{\n  "name": "Toolbox",\n  "version": 2,\n  "tags": ["web", "offline"],\n  "owner": {\n    "name": "Ada",\n    "admin": true\n  }\n}',
    output:
      'name = "Toolbox"\nversion = 2\ntags = [ "web", "offline" ]\n\n[owner]\nname = "Ada"\nadmin = true',
  },
]

export const invalid = ['{"name": "x",}', "{'single': 1}"]
