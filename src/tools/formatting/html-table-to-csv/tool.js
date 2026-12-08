import { writeCsv } from '#lib/data/csv.js'
import { pickTable, TABLE_FIELD } from '#lib/markup/html.js'

export const inputLabel = 'HTML'
export const outputLabel = 'CSV'

export const options = [
  TABLE_FIELD,
  {
    id: 'delimiter',
    type: 'select',
    label: 'Delimiter',
    default: ',',
    data: [
      { value: ',', label: 'Comma (,)' },
      { value: ';', label: 'Semicolon (;)' },
      { value: '\t', label: 'Tab' },
    ],
  },
]

export const run = (input, { table, delimiter }) =>
  writeCsv(pickTable(input, table).cells, { delimiter })

export const examples = [
  {
    input:
      '<table>\n  <tr><th>Name</th><th>City</th></tr>\n  <tr><td>Ada</td><td>London, UK</td></tr>\n  <tr><td colspan="2">Total: 1</td></tr>\n</table>',
    output: 'Name,City\nAda,"London, UK"\nTotal: 1,Total: 1',
  },
  {
    input: '<table><tr><td>a</td><td>b</td></tr></table>',
    options: { delimiter: ';' },
    output: 'a;b',
  },
]

export const invalid = [
  '<p>No table here</p>',
  { input: '<table><tr><td>1</td></tr></table>', options: { table: 3 } },
]
