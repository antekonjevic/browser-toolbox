import { headerNames, typedValue } from '#lib/data/csv.js'
import { TYPES_FIELD, writeJson } from '#lib/data/data-formats.js'
import { pickTable, TABLE_FIELD } from '#lib/markup/html.js'

export const inputLabel = 'HTML'
export const outputLabel = 'JSON'

export const options = [
  TABLE_FIELD,
  { id: 'header', type: 'switch', label: 'First row names the columns', default: true },
  TYPES_FIELD,
]

export function run(input, { table, header, types }) {
  const { cells } = pickTable(input, table)
  const convert = types ? typedValue : (value) => value
  if (!header) return writeJson(cells.map((row) => row.map(convert)))
  const names = headerNames(cells[0])
  return writeJson(
    cells
      .slice(1)
      .map((row) => Object.fromEntries(row.map((value, i) => [names[i], convert(value)]))),
  )
}

export const examples = [
  {
    input:
      '<table>\n  <tr><th>Name</th><th>Age</th></tr>\n  <tr><td>Ada</td><td>36</td></tr>\n  <tr><td>Alan</td><td>41</td></tr>\n</table>',
    output:
      '[\n  {\n    "Name": "Ada",\n    "Age": 36\n  },\n  {\n    "Name": "Alan",\n    "Age": 41\n  }\n]',
  },
  {
    input:
      '<p>First</p><table><tr><td>a</td></tr></table><table><tr><td colspan="2">007</td></tr></table>',
    options: { table: 2, header: false, types: false },
    output: '[\n  [\n    "007",\n    "007"\n  ]\n]',
  },
]

export const invalid = ['<p>No table here</p>']
