import { readXml, TYPES_FIELD, writeJson } from '../../lib/data-formats.js'

export const inputLabel = 'XML'
export const outputLabel = 'JSON'

export const options = [TYPES_FIELD]

export function run(input, { types }) {
  const value = readXml(input, { types })
  return writeJson(value)
}

export const examples = [
  {
    input:
      '<project version="2">\n  <name>Toolbox</name>\n  <tag>web</tag>\n  <tag>offline</tag>\n  <owner admin="true">Ada</owner>\n</project>',
    output:
      '{\n  "project": {\n    "@version": 2,\n    "name": "Toolbox",\n    "tag": [\n      "web",\n      "offline"\n    ],\n    "owner": {\n      "@admin": true,\n      "#text": "Ada"\n    }\n  }\n}',
  },
]

export const invalid = ['<a><b></a>', '<a>x & y</a>']
