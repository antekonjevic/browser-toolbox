import { writeToml } from '#lib/data/toml-format.js'
import { readYaml } from '#lib/data/yaml-format.js'

export const inputLabel = 'YAML'
export const outputLabel = 'TOML'

export function run(input) {
  const value = readYaml(input)
  return writeToml(value)
}

export const examples = [
  {
    input:
      'name: Toolbox\nversion: 2\ntags:\n  - web\n  - offline\nowner:\n  name: Ada\n  admin: true',
    output:
      'name = "Toolbox"\nversion = 2\ntags = [ "web", "offline" ]\n\n[owner]\nname = "Ada"\nadmin = true',
  },
]

export const invalid = ['a: 1\n b: 2', 'key: [unclosed']
