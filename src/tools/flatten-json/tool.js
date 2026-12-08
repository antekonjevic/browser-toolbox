import { parseJsonTree, printJson } from '../../lib/json.js'
import { ARRAYS_FIELD, SEPARATOR_FIELD, flattenTree } from '../../lib/json-tools.js'

export const inputLabel = 'JSON'

export const options = [SEPARATOR_FIELD, ARRAYS_FIELD]

export const run = (input, { separator, arrays }) =>
  printJson(flattenTree(parseJsonTree(input).tree, { separator, arrays }), '2')

export const examples = [
  {
    input:
      '{\n  "user": {\n    "name": "Ada",\n    "langs": [\n      "en",\n      "fr"\n    ]\n  }\n}',
    output: '{\n  "user.name": "Ada",\n  "user.langs.0": "en",\n  "user.langs.1": "fr"\n}',
  },
  {
    input: '{\n  "user": {\n    "langs": [\n      "en"\n    ]\n  }\n}',
    options: { separator: '/', arrays: 'brackets' },
    output: '{\n  "user/langs[0]": "en"\n}',
  },
]

export const invalid = ['"just a string"', '{"a.b": 1, "a": {"b": 2}}']
