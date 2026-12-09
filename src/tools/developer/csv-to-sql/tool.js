import { DELIMITER_FIELD, HEADER_FIELD, checkWidths, headerNames, parseCsv } from '#lib/data/csv.js'
import {
  CREATE_FIELD,
  PER_ROW_FIELD,
  SQL_DATABASE_FIELD,
  SQL_TABLE_FIELD,
  cellValue,
  insertSql,
} from '#lib/codegen/sql-insert.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'CSV'
export const outputLabel = 'SQL'

export const options = [
  SQL_TABLE_FIELD,
  SQL_DATABASE_FIELD,
  DELIMITER_FIELD,
  HEADER_FIELD,
  {
    id: 'types',
    type: 'switch',
    label: 'Numbers, true, false and empty cells as values, not text',
    default: true,
  },
  PER_ROW_FIELD,
  CREATE_FIELD,
]

export function run(input, { delimiter, header, types, ...options }) {
  const { rows } = parseCsv(input, { delimiter })
  if (rows.length === 0) throw new ToolError('There is no CSV to read.')
  const width = checkWidths(rows)
  const columns = header
    ? headerNames(rows[0])
    : Array.from({ length: width }, (_, i) => `column_${i + 1}`)
  const body = (header ? rows.slice(1) : rows).map((row) =>
    row.map((cell) => cellValue(cell, types)),
  )
  return insertSql(columns, body, options)
}

export const examples = [
  {
    input: "id,name,active\n1,Ada Lovelace,true\n2,Grace O'Brien,false\n3,,true",
    options: { table: 'users' },
    output:
      "INSERT INTO users (id, name, active) VALUES\n  (1, 'Ada Lovelace', TRUE),\n  (2, 'Grace O''Brien', FALSE),\n  (3, NULL, TRUE);",
  },
  {
    input: 'order;total;note\n007;12.50;"said ""hi"""\n008;1e3;C:\\temp',
    options: { table: 'shop.order', database: 'mysql', perRow: true },
    output:
      "INSERT INTO shop.`order` (`order`, total, note) VALUES ('007', 12.50, 'said \"hi\"');\nINSERT INTO shop.`order` (`order`, total, note) VALUES ('008', 1e3, 'C:\\\\temp');",
  },
  {
    input:
      'id,price,born,seen,ok,name,big,mixed\n1,9.5,1815-12-10,2026-01-31 14:30:00,true,Zoë,3000000000,1\n2,10,1906-12-09,2026-02-01T08:00,false,,4,x',
    options: { table: 'people', database: 'sqlserver', create: true },
    output:
      "CREATE TABLE people (\n  id INT,\n  price FLOAT,\n  born DATE,\n  seen DATETIME2,\n  ok BIT,\n  name NVARCHAR(255),\n  big BIGINT,\n  mixed NVARCHAR(255)\n);\n\nINSERT INTO people (id, price, born, seen, ok, name, big, mixed) VALUES\n  (1, 9.5, '1815-12-10', '2026-01-31 14:30:00', 1, N'Zoë', 3000000000, '1'),\n  (2, 10, '1906-12-09', '2026-02-01T08:00', 0, NULL, 4, 'x');",
  },
  {
    input: '1\tone\n2\ttwo',
    options: { header: false, types: false, database: 'sqlite', create: true },
    output:
      "CREATE TABLE my_table (\n  column_1 TEXT,\n  column_2 TEXT\n);\n\nINSERT INTO my_table (column_1, column_2) VALUES\n  ('1', 'one'),\n  ('2', 'two');",
  },
  {
    input: 'flag,when,n\ntrue,2026-01-01,\nNULL,2026-01-02,',
    options: { database: 'sqlite', create: true },
    output:
      'CREATE TABLE my_table (\n  flag INTEGER,\n  "when" TEXT,\n  n TEXT\n);\n\nINSERT INTO my_table (flag, "when", n) VALUES\n  (1, \'2026-01-01\', NULL),\n  (NULL, \'2026-01-02\', NULL);',
  },
]

export const invalid = ['a,b\n1,2,3', 'a,b', { input: 'a,b\n1,2', options: { table: ' ' } }]
