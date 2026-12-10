import { DELIMITER_FIELD, HEADER_FIELD, parseCsv } from '#lib/data/csv.js'
import { markdownTable } from '#lib/text/tables.js'

export const inputLabel = 'CSV'
export const outputLabel = 'Markdown table'

export const options = [
  DELIMITER_FIELD,
  HEADER_FIELD,
  {
    id: 'align',
    type: 'select',
    label: 'Align the columns',
    data: [
      { value: 'none', label: 'Not set' },
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
    default: 'none',
  },
  { id: 'pretty', type: 'switch', label: 'Line up the columns', default: true },
]

export function run(input, { delimiter, header, align, pretty }) {
  const { rows } = parseCsv(input, { delimiter })
  return markdownTable(rows, { header, align, pretty })
}

export const examples = [
  {
    input: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
    output:
      '| name | age | city     |\n| ---- | --- | -------- |\n| Ada  | 36  | London   |\n| Alan | 41  | Wilmslow |',
  },
  {
    input: 'item;price\n"Tea, green";3.50\nCoffee;12',
    options: { align: 'right' },
    output:
      '|       item | price |\n| ---------: | ----: |\n| Tea, green |  3.50 |\n|     Coffee |    12 |',
  },
  {
    input: 'a|b,note\n"two\nlines",x',
    options: { pretty: false },
    output: '| a\\|b | note |\n| --- | --- |\n| two<br>lines | x |',
  },
  {
    input: '1,2,3\n4,5',
    options: { header: false, align: 'center' },
    output: '|     |     |     |\n| :-: | :-: | :-: |\n|  1  |  2  |  3  |\n|  4  |  5  |     |',
  },
  {
    input: 'name\tscore\n漢字\t10\n👍🏽\t9',
    output: '| name | score |\n| ---- | ----- |\n| 漢字 | 10    |\n| 👍🏽   | 9     |',
  },
]

export const invalid = ['a,b\n"unclosed']
