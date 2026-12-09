import { writeCsv } from '#lib/data/csv.js'
import { MOCK_COLUMNS, mockRows } from '#lib/data/mock-data.js'

export const outputLabel = 'Data'

// The data is random: the button makes a new set.
export const again = 'Generate again'

export const fields = [
  {
    id: 'columns',
    type: 'chips',
    label: 'Columns',
    data: MOCK_COLUMNS,
    default: ['id', 'name', 'email', 'city', 'country'],
    required: true,
  },
  { id: 'rows', type: 'number', label: 'Rows', default: 10, min: 1, max: 1000, integer: true },
  {
    id: 'format',
    type: 'segmented',
    label: 'Format',
    data: [
      { value: 'json', label: 'JSON' },
      { value: 'csv', label: 'CSV' },
    ],
    default: 'json',
  },
]

export function build({ columns, rows, format }, random, now) {
  const data = mockRows(columns, rows, random, now)
  if (format === 'json') return JSON.stringify(data, null, 2)
  return writeCsv([Object.keys(data[0]), ...data.map((row) => Object.values(row).map(String))])
}

export const examples = [
  {
    values: { columns: ['id', 'name', 'email'], rows: 2, format: 'json' },
    seed: 1,
    output:
      '[\n  {\n    "id": 1,\n    "name": "Ethan Fischer",\n    "email": "ethan.fischer@example.com"\n  },\n  {\n    "id": 2,\n    "name": "Leila Khan",\n    "email": "leila.khan@example.net"\n  }\n]',
    pattern:
      /^\[\n {2}\{\n {4}"id": 1,\n {4}"name": "[^"]+",\n {4}"email": "[a-z.]+@example\.(com|org|net)"\n {2}\},/,
  },
  {
    values: { columns: ['name', 'city', 'active', 'amount'], rows: 3, format: 'csv' },
    seed: 2,
    output:
      'name,city,active,amount\nPriya Müller,Zagreb,false,433.25\nOlivia Okafor,Singapore,true,535.52\nJonas Mendes,Mumbai,true,891.54',
    pattern: /^name,city,active,amount\n/,
  },
]
