import { pairsToValue, queryPairs } from '#lib/net/query-string.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Query string or URL'
export const outputLabel = 'JSON'

export const options = [
  { id: 'nested', type: 'switch', label: 'Brackets make objects and lists', default: true },
  { id: 'types', type: 'switch', label: 'Numbers, true, false and null as values', default: false },
]

export function run(input, options) {
  const pairs = queryPairs(input)
  if (pairs.length === 0) {
    throw new ToolError('There are no parameters here. A query string looks like name=Ada&page=2.')
  }
  return JSON.stringify(pairsToValue(pairs, options), null, 2)
}

export const examples = [
  {
    input: 'name=Ada%20Lovelace&page=2&tag=math&tag=poetry',
    output:
      '{\n  "name": "Ada Lovelace",\n  "page": "2",\n  "tag": [\n    "math",\n    "poetry"\n  ]\n}',
  },
  {
    input: 'https://example.com/search?q=caf%C3%A9+au+lait&sort=price#results',
    output: '{\n  "q": "café au lait",\n  "sort": "price"\n}',
  },
  {
    input: '?user[name]=Ada&user[langs][]=en&user[langs][]=fr&item[0]=a&item[1]=b&flag&empty=',
    output:
      '{\n  "user": {\n    "name": "Ada",\n    "langs": [\n      "en",\n      "fr"\n    ]\n  },\n  "item": [\n    "a",\n    "b"\n  ],\n  "flag": "",\n  "empty": ""\n}',
  },
  {
    input: 'user[name]=Ada&tag[]=a&page=2&ok=true&none=null&zip=01234&ratio=0.5',
    options: { nested: false, types: true },
    output:
      '{\n  "user[name]": "Ada",\n  "tag[]": "a",\n  "page": 2,\n  "ok": true,\n  "none": null,\n  "zip": "01234",\n  "ratio": 0.5\n}',
  },
  {
    input: 'a=1;a=2;a=3&b[][x]=1&b[][x]=2&c[k]=1&c[k]=2&d=x&d[y]=z',
    output:
      '{\n  "a": [\n    "1",\n    "2",\n    "3"\n  ],\n  "b": [\n    {\n      "x": "1"\n    },\n    {\n      "x": "2"\n    }\n  ],\n  "c": {\n    "k": [\n      "1",\n      "2"\n    ]\n  },\n  "d": {\n    "y": "z"\n  }\n}',
  },
]

export const invalid = ['name=100%', 'https://example.com/page', '']
