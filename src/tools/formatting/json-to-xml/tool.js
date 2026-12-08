import { readJsonValue, writeXml } from '#lib/data/data-formats.js'

export const inputLabel = 'JSON'
export const outputLabel = 'XML'

export function run(input) {
  const value = readJsonValue(input)
  return writeXml(value)
}

export const examples = [
  {
    input:
      '{\n  "name": "Toolbox",\n  "version": 2,\n  "tags": ["web", "offline"],\n  "owner": {\n    "name": "Ada",\n    "admin": true\n  }\n}',
    output:
      '<?xml version="1.0" encoding="UTF-8"?>\n<root>\n  <name>Toolbox</name>\n  <version>2</version>\n  <tags>web</tags>\n  <tags>offline</tags>\n  <owner>\n    <name>Ada</name>\n    <admin>true</admin>\n  </owner>\n</root>',
  },
]

export const invalid = ['{"name": "x",}', "{'single': 1}"]
