import { readXml, TYPES_FIELD } from '#lib/data/data-formats.js'
import { writeYaml } from '#lib/data/yaml-format.js'

export const inputLabel = 'XML'
export const outputLabel = 'YAML'

export const options = [TYPES_FIELD]

export function run(input, { types }) {
  const value = readXml(input, { types })
  return writeYaml(value)
}

export const examples = [
  {
    input:
      '<project version="2">\n  <name>Toolbox</name>\n  <tag>web</tag>\n  <tag>offline</tag>\n  <owner admin="true">Ada</owner>\n</project>',
    output:
      'project:\n  "@version": 2\n  name: Toolbox\n  tag:\n    - web\n    - offline\n  owner:\n    "@admin": true\n    "#text": Ada',
  },
]

export const invalid = ['<a><b></a>', '<a>x & y</a>']
