import { readJson } from '#lib/data/json.js'
import { valueToQuery } from '#lib/net/query-string.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Query string'

export const options = [
  {
    id: 'arrays',
    type: 'select',
    label: 'Write a list as',
    data: [
      { value: 'repeat', label: 'The name again (tag=a&tag=b)' },
      { value: 'brackets', label: 'Brackets (tag[]=a&tag[]=b)' },
      { value: 'indices', label: 'Numbered (tag[0]=a&tag[1]=b)' },
      { value: 'comma', label: 'Commas (tag=a,b)' },
    ],
    default: 'repeat',
  },
  {
    id: 'spaces',
    type: 'segmented',
    label: 'Write a space as',
    data: [
      { value: 'percent', label: '%20' },
      { value: 'plus', label: '+' },
    ],
    default: 'percent',
  },
  { id: 'mark', type: 'switch', label: 'Start with a question mark', default: false },
]

export function run(input, { arrays, spaces, mark }) {
  const query = valueToQuery(readJson(input), { arrays, plus: spaces === 'plus' })
  return mark && query !== '' ? `?${query}` : query
}

export const examples = [
  {
    input: '{ "name": "Ada Lovelace", "page": 2, "tag": ["math", "poetry"] }',
    output: 'name=Ada%20Lovelace&page=2&tag=math&tag=poetry',
  },
  {
    input:
      '{"q": "café & crème", "user": {"name": "Ada", "langs": ["en", "fr"]}, "ok": true, "none": null}',
    options: { arrays: 'brackets', spaces: 'plus', mark: true },
    output:
      '?q=caf%C3%A9+%26+cr%C3%A8me&user[name]=Ada&user[langs][]=en&user[langs][]=fr&ok=true&none=',
  },
  {
    input: '{"tag": ["a b", "c"], "items": [{"id": 1}, {"id": 2}], "grid": [[1, 2], [3]]}',
    options: { arrays: 'indices' },
    output:
      'tag[0]=a%20b&tag[1]=c&items[0][id]=1&items[1][id]=2&grid[0][0]=1&grid[0][1]=2&grid[1][0]=3',
  },
  {
    input: '{"tag": ["a b", null, 3], "items": [{"id": 1}]}',
    options: { arrays: 'comma' },
    output: 'tag=a%20b,,3&items[0][id]=1',
  },
  { input: '{}', options: { mark: true }, output: '' },
]

export const invalid = ['[1, 2]', '"text"', 'null', '{name: Ada}']
