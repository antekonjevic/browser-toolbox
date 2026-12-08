import { writeJson } from '../../lib/data-formats.js'
import { readYaml } from '../../lib/yaml-format.js'

export const inputLabel = 'YAML'
export const outputLabel = 'JSON'

export function run(input) {
  const value = readYaml(input)
  return writeJson(value)
}

export const examples = [
  {
    input:
      'name: Toolbox\nversion: 2\ntags:\n  - web\n  - offline\nowner:\n  name: Ada\n  admin: true',
    output:
      '{\n  "name": "Toolbox",\n  "version": 2,\n  "tags": [\n    "web",\n    "offline"\n  ],\n  "owner": {\n    "name": "Ada",\n    "admin": true\n  }\n}',
  },
]

export const invalid = ['a: 1\n b: 2', 'key: [unclosed']
