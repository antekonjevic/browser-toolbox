import { writeJson } from '../../lib/data-formats.js'
import { readToml } from '../../lib/toml-format.js'

export const inputLabel = 'TOML'
export const outputLabel = 'JSON'

export function run(input) {
  const value = readToml(input)
  return writeJson(value)
}

export const examples = [
  {
    input:
      'name = "Toolbox"\nversion = 2\ntags = ["web", "offline"]\n\n[owner]\nname = "Ada"\nadmin = true',
    output:
      '{\n  "name": "Toolbox",\n  "version": 2,\n  "tags": [\n    "web",\n    "offline"\n  ],\n  "owner": {\n    "name": "Ada",\n    "admin": true\n  }\n}',
  },
]

export const invalid = ['name = ', '[table\nx = 1']
