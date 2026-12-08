import { writeXml } from '../../lib/data-formats.js'
import { readToml } from '../../lib/toml-format.js'

export const inputLabel = 'TOML'
export const outputLabel = 'XML'

export function run(input) {
  const value = readToml(input)
  return writeXml(value)
}

export const examples = [
  {
    input:
      'name = "Toolbox"\nversion = 2\ntags = ["web", "offline"]\n\n[owner]\nname = "Ada"\nadmin = true',
    output:
      '<?xml version="1.0" encoding="UTF-8"?>\n<root>\n  <name>Toolbox</name>\n  <version>2</version>\n  <tags>web</tags>\n  <tags>offline</tags>\n  <owner>\n    <name>Ada</name>\n    <admin>true</admin>\n  </owner>\n</root>',
  },
]

export const invalid = ['name = ', '[table\nx = 1']
