import { jsonToMysql, TABLE_NAME_FIELD } from '#lib/codegen/json-database.js'

export const inputLabel = 'JSON'
export const outputLabel = 'MySQL'

export const options = [TABLE_NAME_FIELD]

export const run = (input, { tableName }) => jsonToMysql(input, { tableName })

export const examples = [
  {
    input:
      '[\n  { "id": 1, "name": "Ada", "email": "ada@example.com", "balance": 12.5, "active": true, "joined": "2024-01-15", "tags": ["admin"] },\n  { "id": 2, "name": "Bo", "email": null, "balance": 0, "active": false, "joined": "2024-02-01", "tags": [] }\n]',
    options: {
      tableName: 'users',
    },
    output:
      'CREATE TABLE `users` (\n  `id` INT NOT NULL,\n  `name` VARCHAR(255) NOT NULL,\n  `email` VARCHAR(255),\n  `balance` DOUBLE NOT NULL,\n  `active` BOOLEAN NOT NULL,\n  `joined` DATE NOT NULL,\n  `tags` JSON NOT NULL,\n  PRIMARY KEY (`id`)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
  },
  {
    input: '{\n  "code": "HR",\n  "population": 3850000,\n  "updated": "2024-05-01T10:00:00Z"\n}',
    options: {
      tableName: 'countries',
    },
    output:
      'CREATE TABLE `countries` (\n  `code` VARCHAR(255) NOT NULL,\n  `population` INT NOT NULL,\n  `updated` DATETIME NOT NULL\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
  },
]

export const invalid = [
  '[1, 2, 3]',
  '{ "name": }',
  {
    input: '{ "a": 1 }',
    options: {
      tableName: ' ',
    },
  },
]
