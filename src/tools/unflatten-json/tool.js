import { parseJsonTree, printJson } from '../../lib/json.js'
import { ARRAYS_FIELD, SEPARATOR_FIELD, unflattenTree } from '../../lib/json-tools.js'

export const inputLabel = 'JSON'

export const options = [SEPARATOR_FIELD, ARRAYS_FIELD]

export const run = (input, { separator, arrays }) =>
  printJson(unflattenTree(parseJsonTree(input).tree, { separator, arrays }), '2')

export const examples = [
  {
    input: '{\n  "user.name": "Ada",\n  "user.langs.0": "en",\n  "user.langs.1": "fr"\n}',
    output:
      '{\n  "user": {\n    "name": "Ada",\n    "langs": [\n      "en",\n      "fr"\n    ]\n  }\n}',
  },
  {
    input: '{\n  "user/langs[0]": "en"\n}',
    options: { separator: '/', arrays: 'brackets' },
    output: '{\n  "user": {\n    "langs": [\n      "en"\n    ]\n  }\n}',
  },
]

export const invalid = ['[1, 2]', '{"a": 1, "a.b": 2}']
