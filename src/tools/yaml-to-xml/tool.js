import { writeXml } from '../../lib/data-formats.js'
import { readYaml } from '../../lib/yaml-format.js'

export const inputLabel = 'YAML'
export const outputLabel = 'XML'

export function run(input) {
  const value = readYaml(input)
  return writeXml(value)
}

export const examples = [
  {
    input:
      'name: Toolbox\nversion: 2\ntags:\n  - web\n  - offline\nowner:\n  name: Ada\n  admin: true',
    output:
      '<?xml version="1.0" encoding="UTF-8"?>\n<root>\n  <name>Toolbox</name>\n  <version>2</version>\n  <tags>web</tags>\n  <tags>offline</tags>\n  <owner>\n    <name>Ada</name>\n    <admin>true</admin>\n  </owner>\n</root>',
  },
]

export const invalid = ['a: 1\n b: 2', 'key: [unclosed']
