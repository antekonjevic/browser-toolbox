import { INDENT_FIELD, parseJsonTree, printJson } from '../../lib/json.js'

export const inputLabel = 'JSON'

export const options = [INDENT_FIELD]

export const run = (input, { indent }) => printJson(parseJsonTree(input).tree, indent)

export const examples = [
  {
    input: '{"name":"Ada","languages":["en","fr"],"active":true,"score":1.50}',
    output:
      '{\n  "name": "Ada",\n  "languages": [\n    "en",\n    "fr"\n  ],\n  "active": true,\n  "score": 1.50\n}',
  },
  {
    input: '[1,{"a":null},[]]',
    options: { indent: 'tab' },
    output: '[\n\t1,\n\t{\n\t\t"a": null\n\t},\n\t[]\n]',
  },
]

export const invalid = ['{"a": 1,}', "{'a': 1}", 'not json']
