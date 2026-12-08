import { INDENT_FIELD, parseJsonTree, printJson } from '../../lib/json.js'
import { sortTree } from '../../lib/json-tools.js'

export const inputLabel = 'JSON'

export const options = [
  {
    id: 'order',
    type: 'segmented',
    label: 'Order',
    default: 'asc',
    data: [
      { value: 'asc', label: 'A to Z' },
      { value: 'desc', label: 'Z to A' },
    ],
  },
  { id: 'deep', type: 'switch', label: 'Nested objects too', default: true },
  INDENT_FIELD,
]

export const run = (input, { order, deep, indent }) =>
  printJson(sortTree(parseJsonTree(input).tree, { descending: order === 'desc', deep }), indent)

export const examples = [
  {
    input: '{"name": "Ada", "address": {"zip": "10115", "city": "Berlin"}, "age": 36}',
    output:
      '{\n  "address": {\n    "city": "Berlin",\n    "zip": "10115"\n  },\n  "age": 36,\n  "name": "Ada"\n}',
  },
  {
    input: '{"b": {"y": 1, "x": 2}, "a": 0}',
    options: { order: 'desc', deep: false },
    output: '{\n  "b": {\n    "y": 1,\n    "x": 2\n  },\n  "a": 0\n}',
  },
]

export const invalid = ['{"a"}']
