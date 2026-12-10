import { OUTPUT_DELIMITER_FIELD, writeCsv } from '#lib/data/csv.js'
import { parseMarkdownTable } from '#lib/text/tables.js'

export const inputLabel = 'Markdown table'
export const outputLabel = 'CSV'

export const options = [OUTPUT_DELIMITER_FIELD]

export function run(input, { outputDelimiter }) {
  const { rows } = parseMarkdownTable(input)
  return writeCsv(rows, { delimiter: outputDelimiter })
}

export const examples = [
  {
    input:
      '| name | age | city     |\n| ---- | --- | -------- |\n| Ada  | 36  | London   |\n| Alan | 41  | Wilmslow |',
    output: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
  },
  {
    input: 'Prices:\n\nitem | price\n:--- | ---:\nTea, green | 3.50\nCoffee | 12\n\nAs of today.',
    output: 'item,price\n"Tea, green",3.50\nCoffee,12',
  },
  {
    input: '| a\\|b | note |\n|---|---|\n| two<br>lines | x |',
    output: 'a|b,note\n"two\nlines",x',
  },
  { input: '| 1 | 2 | 3 |\n| 4 | 5 |', options: { outputDelimiter: ';' }, output: '1;2;3\n4;5;' },
]

export const invalid = ['no table here', '']
