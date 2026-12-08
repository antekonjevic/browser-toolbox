import { readToml } from '#lib/data/toml-format.js'
import { writeYaml } from '#lib/data/yaml-format.js'

export const inputLabel = 'TOML'
export const outputLabel = 'YAML'

export function run(input) {
  const value = readToml(input)
  return writeYaml(value)
}

export const examples = [
  {
    input:
      'name = "Toolbox"\nversion = 2\ntags = ["web", "offline"]\n\n[owner]\nname = "Ada"\nadmin = true',
    output:
      'name: Toolbox\nversion: 2\ntags:\n  - web\n  - offline\nowner:\n  name: Ada\n  admin: true',
  },
]

export const invalid = ['name = ', '[table\nx = 1']
