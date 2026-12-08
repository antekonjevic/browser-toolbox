import { parseJsonTree } from '#lib/data/json.js'
import { describeTree, treeStats } from '#lib/data/json-tools.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Result'

export function run(input) {
  const { tree, duplicates } = parseJsonTree(input)
  const { depth, values } = treeStats(tree)
  const lines = [
    'Valid JSON.',
    '',
    `Top level: ${describeTree(tree)}`,
    `Nesting depth: ${depth}`,
    `Values: ${values}`,
  ]
  for (const { key, line, column } of duplicates) {
    lines.push(
      '',
      `Warning: the key "${key}" appears again at line ${line}, column ${column}. Most programs keep only the last one.`,
    )
  }
  return lines.join('\n')
}

export const examples = [
  {
    input: '{"name": "Ada", "tags": ["math", "code"]}',
    output: 'Valid JSON.\n\nTop level: an object with 2 keys\nNesting depth: 2\nValues: 5',
  },
  {
    input: '{\n  "id": 1,\n  "id": 2\n}',
    output:
      'Valid JSON.\n\nTop level: an object with 2 keys\nNesting depth: 1\nValues: 3\n\nWarning: the key "id" appears again at line 3, column 3. Most programs keep only the last one.',
  },
]

export const invalid = ['{"a": 1,}', '[1 2]', "{'single': 'quotes'}"]
