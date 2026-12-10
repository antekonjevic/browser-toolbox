import { DELIMITER_FIELD, HEADER_FIELD, parseCsv } from '#lib/data/csv.js'
import { drawTable } from '#lib/text/tables.js'

export const inputLabel = 'CSV'
export const outputLabel = 'Table'

export const options = [
  DELIMITER_FIELD,
  {
    id: 'style',
    type: 'select',
    label: 'Lines',
    data: [
      { value: 'light', label: 'Light: ┌─┬─┐' },
      { value: 'rounded', label: 'Rounded: ╭─┬─╮' },
      { value: 'heavy', label: 'Heavy: ┏━┳━┓' },
      { value: 'double', label: 'Double: ╔═╦═╗' },
      { value: 'ascii', label: 'Plain ASCII: +---+' },
    ],
    default: 'light',
  },
  { ...HEADER_FIELD, label: 'Line under the first row' },
  { id: 'rowLines', type: 'switch', label: 'Line between all rows', default: false },
  { id: 'numbers', type: 'switch', label: 'Numbers to the right', default: true },
]

export function run(input, { delimiter, ...how }) {
  const { rows } = parseCsv(input, { delimiter })
  return drawTable(rows, how)
}

export const examples = [
  {
    input: 'name,age,city\nAda,36,London\nAlan,41,Wilmslow',
    output:
      '┌──────┬─────┬──────────┐\n│ name │ age │ city     │\n├──────┼─────┼──────────┤\n│ Ada  │  36 │ London   │\n│ Alan │  41 │ Wilmslow │\n└──────┴─────┴──────────┘',
  },
  {
    input: 'item;price\nTea;3.50\nCoffee;12',
    options: { style: 'ascii' },
    output:
      '+--------+-------+\n| item   | price |\n+--------+-------+\n| Tea    |  3.50 |\n| Coffee |    12 |\n+--------+-------+',
  },
  {
    input: 'a,b\n"two\nlines",1\nx,2',
    options: { style: 'double', rowLines: true, numbers: false },
    output:
      '╔═══════╦═══╗\n║ a     ║ b ║\n╠═══════╬═══╣\n║ two   ║ 1 ║\n║ lines ║   ║\n╠═══════╬═══╣\n║ x     ║ 2 ║\n╚═══════╩═══╝',
  },
  {
    input: '1,2,3\n4,5',
    options: { style: 'rounded', header: false },
    output: '╭───┬───┬───╮\n│ 1 │ 2 │ 3 │\n│ 4 │ 5 │   │\n╰───┴───┴───╯',
  },
  {
    input: 'name\tscore\n漢字\t10\n👍🏽\t9',
    options: { style: 'heavy' },
    output:
      '┏━━━━━━┳━━━━━━━┓\n┃ name ┃ score ┃\n┣━━━━━━╋━━━━━━━┫\n┃ 漢字 ┃    10 ┃\n┃ 👍🏽   ┃     9 ┃\n┗━━━━━━┻━━━━━━━┛',
  },
]

export const invalid = ['a,b\n"unclosed']
