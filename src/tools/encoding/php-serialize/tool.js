import { phpSerialize } from '#lib/serialization/php-serialize.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Serialized PHP'

export function run(input) {
  let value
  try {
    value = JSON.parse(input)
  } catch {
    throw new ToolError('This is not valid JSON.')
  }
  return phpSerialize(value)
}

export const examples = [
  {
    input: '{\n  "a": 1,\n  "b": {\n    "x": null\n  }\n}',
    output: 'a:2:{s:1:"a";i:1;s:1:"b";a:1:{s:1:"x";N;}}',
  },
  {
    input: '[\n  1,\n  "two",\n  [\n    3\n  ]\n]',
    output: 'a:3:{i:0;i:1;i:1;s:3:"two";i:2;a:1:{i:0;i:3;}}',
  },
  { input: '"café \\"quoted\\""', output: 's:14:"café "quoted"";' },
]

export const invalid = ['{a: 1}', '']
