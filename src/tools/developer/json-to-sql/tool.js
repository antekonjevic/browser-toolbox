import { readJson } from '#lib/data/json.js'
import {
  CREATE_FIELD,
  PER_ROW_FIELD,
  SQL_DATABASE_FIELD,
  SQL_TABLE_FIELD,
  insertSql,
} from '#lib/codegen/sql-insert.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'JSON'
export const outputLabel = 'SQL'

export const options = [SQL_TABLE_FIELD, SQL_DATABASE_FIELD, PER_ROW_FIELD, CREATE_FIELD]

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

export function run(input, options) {
  const value = readJson(input)
  // One object is a table of one row.
  const records = isObject(value) ? [value] : value
  if (!Array.isArray(records) || !records.every(isObject)) {
    throw new ToolError('The JSON must be a list of objects, such as [{"id": 1}, {"id": 2}].')
  }
  // Every key that any row has is a column; a row without it gets NULL.
  const columns = [...new Set(records.flatMap(Object.keys))]
  if (columns.length === 0)
    throw new ToolError('The objects have no keys, so there are no columns.')
  return insertSql(
    columns,
    records.map((record) => columns.map((column) => record[column])),
    options,
  )
}

export const examples = [
  {
    input:
      '[\n  { "id": 1, "name": "Ada Lovelace", "active": true },\n  { "id": 2, "name": "Grace O\'Brien", "active": false }\n]',
    options: { table: 'users' },
    output:
      "INSERT INTO users (id, name, active) VALUES\n  (1, 'Ada Lovelace', TRUE),\n  (2, 'Grace O''Brien', FALSE);",
  },
  {
    input:
      '[{"id": 1, "tags": ["a", "b"], "meta": {"x": 1}, "note": null}, {"id": 2, "extra": 1.5, "order": "C:\\\\temp", "tags": 7}]',
    options: { database: 'mysql', perRow: true, create: true },
    output:
      "CREATE TABLE my_table (\n  id INT,\n  tags VARCHAR(255),\n  meta VARCHAR(255),\n  note VARCHAR(255),\n  extra DOUBLE,\n  `order` VARCHAR(255)\n);\n\nINSERT INTO my_table (id, tags, meta, note, extra, `order`) VALUES (1, '[\"a\",\"b\"]', '{\"x\":1}', NULL, NULL, NULL);\nINSERT INTO my_table (id, tags, meta, note, extra, `order`) VALUES (2, '7', NULL, NULL, 1.5, 'C:\\\\temp');",
  },
  {
    input: '{"select": "ünï", "ok": true, "n": 12345678901, "when": "2026-01-31T14:30:00"}',
    options: { database: 'sqlserver', create: true },
    output:
      "CREATE TABLE my_table (\n  [select] NVARCHAR(255),\n  ok BIT,\n  n BIGINT,\n  [when] DATETIME2\n);\n\nINSERT INTO my_table ([select], ok, n, [when]) VALUES\n  (N'ünï', 1, 12345678901, '2026-01-31T14:30:00');",
  },
  {
    input:
      '[{"a": true, "t": "2026-01-01 10:00", "d": "2026-01-01", "mixed": true}, {"mixed": "x"}]',
    options: { create: true },
    output:
      "CREATE TABLE my_table (\n  a BOOLEAN,\n  t TIMESTAMP,\n  d DATE,\n  mixed TEXT\n);\n\nINSERT INTO my_table (a, t, d, mixed) VALUES\n  (TRUE, '2026-01-01 10:00', '2026-01-01', 'true'),\n  (NULL, NULL, NULL, 'x');",
  },
]

export const invalid = [
  '[1, 2]',
  '"text"',
  '[]',
  '[{}]',
  '{bad json}',
  '[{"": 1}]',
  { input: '[{"a": 1}]', options: { table: ' ' } },
]
