export default {
  slug: 'json-to-mysql-schema',
  title: 'JSON to MySQL schema',
  description:
    'Generate a MySQL CREATE TABLE statement from sample JSON rows: column types from the values, NOT NULL where every row has one.',
  kind: 'transform',
  keywords: [
    'json to sql',
    'create table generator',
    'mysql table from json',
    'json to ddl',
    'infer schema',
  ],
  related: ['json-to-mongoose-schema', 'sql-to-prisma', 'sql-to-drizzle', 'json-to-typescript'],
}
