import { parseJsonTree, printJson } from '../../lib/json.js'

export const inputLabel = 'JSON'

export const run = (input) => printJson(parseJsonTree(input).tree, 0)

export const examples = [
  {
    input: '{\n  "name": "Ada",\n  "languages": [ "en", "fr" ],\n  "score": 1.50\n}',
    output: '{"name":"Ada","languages":["en","fr"],"score":1.50}',
  },
  { input: '[ "a b" ,\t12345678901234567890 ]', output: '["a b",12345678901234567890]' },
]

export const invalid = ['[1, 2', '{"a": undefined}']
